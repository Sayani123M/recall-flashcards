import { Router } from 'express';
import mongoose from 'mongoose';
import { Flashcard, ReviewLog, StudySession, Deck } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { scheduleReview } from '../services/scheduler.js';
const router=Router();router.use(requireAuth);
router.get('/recommendations',async(req,res,next)=>{try{
 const now=new Date();
 const fourteenDaysAgo=new Date(now.getTime()-14*86400000);
 const sevenDaysAgo=new Date(now.getTime()-7*86400000);
 const thirtyDaysAgo=new Date(now.getTime()-30*86400000);
 const [decks,cardCounts,reviewStats]=await Promise.all([
  Deck.find({user:req.user._id}).select('title description color createdAt').lean(),
  Flashcard.aggregate([{$match:{user:req.user._id}},{$group:{_id:'$deck',cardCount:{$sum:1}}}]),
  ReviewLog.aggregate([
   {$match:{user:req.user._id}},
   {$group:{
    _id:'$deck',
    lastReviewedAt:{$max:'$reviewedAt'},
    hardRatings:{$sum:{$cond:[{$eq:['$rating','hard']},1,0]}},
    recentHardRatings:{$sum:{$cond:[{$and:[{$eq:['$rating','hard']},{$gte:['$reviewedAt',thirtyDaysAgo]}]},1,0]}},
    hardCardIds:{$addToSet:{$cond:[{$eq:['$rating','hard']},'$card',null]}},
    lastHardAt:{$max:{$cond:[{$eq:['$rating','hard']},'$reviewedAt',null]}}
   }}
  ])
 ]);
 const countByDeck=new Map(cardCounts.map(x=>[String(x._id),x.cardCount]));
 const statsByDeck=new Map(reviewStats.map(x=>[String(x._id),x]));
 const neglectedDecks=decks.map(deck=>{
  const stats=statsByDeck.get(String(deck._id));
  const lastReviewedAt=stats?.lastReviewedAt||null;
  const referenceDate=lastReviewedAt||deck.createdAt;
  const daysSinceReview=Math.max(0,Math.floor((now-referenceDate)/86400000));
  const cardCount=countByDeck.get(String(deck._id))||0;
  return {_id:deck._id,title:deck.title,description:deck.description,color:deck.color,cardCount,lastReviewedAt,daysSinceReview,neverReviewed:!lastReviewedAt,priority:daysSinceReview>=30?'high':daysSinceReview>=14?'medium':'low'};
 }).filter(deck=>deck.cardCount>0&&((deck.lastReviewedAt&&deck.daysSinceReview>=14)||(!deck.lastReviewedAt&&deck.daysSinceReview>=7)))
  .sort((a,b)=>b.daysSinceReview-a.daysSinceReview).slice(0,8);
 const difficultDecks=decks.map(deck=>{
  const stats=statsByDeck.get(String(deck._id));
  if(!stats||!stats.hardRatings)return null;
  const hardCardCount=(stats.hardCardIds||[]).filter(Boolean).length;
  return {_id:deck._id,title:deck.title,description:deck.description,color:deck.color,hardRatings:stats.hardRatings,recentHardRatings:stats.recentHardRatings,hardCardCount,lastHardAt:stats.lastHardAt,priority:stats.recentHardRatings>=3?'high':stats.recentHardRatings>0?'medium':'low'};
 }).filter(Boolean).sort((a,b)=>b.recentHardRatings-a.recentHardRatings||b.hardRatings-a.hardRatings).slice(0,8);
 res.json({neglectedDecks,difficultDecks});
 }catch(e){next(e);}});
router.get('/queue',async(req,res,next)=>{try{
 const limit=Math.min(Math.max(Number(req.query.limit)||30,1),100);
 const {mode='due',deckId}=req.query;
 const filter={user:req.user._id};
 if(deckId)filter.deck=deckId;
 let cards;
 if(mode==='neglected'){
  if(!deckId)return res.status(400).json({message:'deckId is required for neglected revision'});
  cards=await Flashcard.find(filter).sort({lastReviewedAt:1,dueDate:1,createdAt:1}).limit(limit).populate('deck','title color');
 }else if(mode==='hard'){
  if(!deckId)return res.status(400).json({message:'deckId is required for difficult-card practice'});
  const hardCardGroups=await ReviewLog.aggregate([
   {$match:{user:req.user._id,deck:new mongoose.Types.ObjectId(deckId),rating:'hard'}},
   {$group:{_id:'$card',hardCount:{$sum:1},lastHardAt:{$max:'$reviewedAt'}}},
   {$sort:{hardCount:-1,lastHardAt:-1}},
   {$limit:limit}
  ]);
  const ids=hardCardGroups.map(x=>x._id);
  const found=await Flashcard.find({...filter,_id:{$in:ids}}).populate('deck','title color');
  const byId=new Map(found.map(card=>[String(card._id),card]));
  cards=ids.map(id=>byId.get(String(id))).filter(Boolean);
 }else{
  filter.dueDate={$lte:new Date()};
  cards=await Flashcard.find(filter).sort({dueDate:1,state:1}).limit(limit).populate('deck','title color');
 }
 res.json({cards,count:cards.length,mode});
 }catch(e){next(e);}});
router.post('/sessions',async(req,res,next)=>{try{const session=await StudySession.create({user:req.user._id});res.status(201).json({session});}catch(e){next(e);}});
router.post('/review',async(req,res,next)=>{try{
 const {cardId,rating,sessionId,responseTimeMs}=req.body;
 if(!cardId||!['again','hard','good','easy'].includes(rating))return res.status(400).json({message:'cardId and a valid rating are required'});
 const card=await Flashcard.findOne({_id:cardId,user:req.user._id});if(!card)return res.status(404).json({message:'Card not found'});
 const session=sessionId?await StudySession.findOne({_id:sessionId,user:req.user._id,status:'active'}):null;
 const previousInterval=card.interval;const next=scheduleReview(card,rating,new Date());
 Object.assign(card,next,{lastReviewedAt:new Date(),totalReviews:card.totalReviews+1,successfulReviews:card.successfulReviews+(rating==='again'?0:1)});
 await card.save();
 await ReviewLog.create({user:req.user._id,card:card._id,deck:card.deck,session:session?session._id:null,rating,previousInterval,nextInterval:next.interval,responseTimeMs:Number.isFinite(responseTimeMs)?Math.max(0,responseTimeMs):undefined});
 if(session){session.cardsSeen+=1;if(rating!=='again')session.correctCount+=1;await session.save();}
 res.json({card,nextReviewAt:card.dueDate,intervalDays:card.interval,state:card.state});
 }catch(e){next(e);}});
router.post('/sessions/:id/complete',async(req,res,next)=>{try{const session=await StudySession.findOne({_id:req.params.id,user:req.user._id});if(!session)return res.status(404).json({message:'Session not found'});session.status='completed';session.completedAt=new Date();session.durationSeconds=Math.max(0,Math.round((session.completedAt-session.startedAt)/1000));await session.save();res.json({session});}catch(e){next(e);}});
router.post('/sample',async(req,res,next)=>{try{const deck=await Deck.create({user:req.user._id,title:'The foundations',description:'A starter deck to explore the RECALL workflow.',category:'Learning',color:'#c7f36b',tags:['starter']});const samples=[['What is spaced repetition?','A learning technique that schedules reviews at increasing intervals to improve long-term retention.'],['What does an API do?','An interface that allows software systems to communicate through defined requests and responses.'],['What is a database index?','A data structure that speeds up queries at the cost of additional storage and write overhead.'],['What is the time complexity of binary search?','O(log n), because the search interval is halved at each step.'],['What is a REST resource?','A conceptual entity identified by a URI and manipulated through standard HTTP methods.']];const cards=await Flashcard.insertMany(samples.map(([front,back])=>({user:req.user._id,deck:deck._id,front,back})));res.status(201).json({deck,cards});}catch(e){next(e);}});
export default router;
