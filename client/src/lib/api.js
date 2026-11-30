const BASE=import.meta.env.VITE_API_URL||'http://localhost:4000/api';
export function token(){return localStorage.getItem('recall_token');}
export async function api(path,options={}){const response=await fetch(`${BASE}${path}`,{...options,headers:{'Content-Type':'application/json',...(token()?{Authorization:`Bearer ${token()}`} : {}),...options.headers}});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||'Request failed');return data;}
