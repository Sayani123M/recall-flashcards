import { Router } from 'express';
import { Flashcard } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
const router=Router();router.use(requireAuth);
router.put('/:id',async(req,res,next)=>{try{const allowed={front:req.body.front,back:req.body.back,tags:req.body.tags,difficulty:req.body.difficulty};Object.keys(allowed).forEach(k=>allowed[k]===undefined&&delete allowed[k]);const card=await Flashcard.findOneAndUpdate({_id:req.params.id,user:req.user._id},{$set:allowed},{new:true,runValidators:true});if(!card)return res.status(404).json({message:'Card not found'});res.json({card});}catch(e){next(e);}});
router.delete('/:id',async(req,res,next)=>{try{const card=await Flashcard.findOneAndDelete({_id:req.params.id,user:req.user._id});if(!card)return res.status(404).json({message:'Card not found'});res.json({message:'Card deleted'});}catch(e){next(e);}});
export default router;
