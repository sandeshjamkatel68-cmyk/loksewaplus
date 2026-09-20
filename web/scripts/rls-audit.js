// Cross-user RLS audit. Creates two throwaway student accounts, tries to read/
// tamper with each other's data, checks anonymous access, and confirms the
// normal quiz flow still works, then deletes the accounts.
// Run: node scripts/rls-audit.js   (needs .env.local with the service key)
require('dotenv').config({path:'.env.local'});
const { createClient } = require('@supabase/supabase-js');
const URL=process.env.NEXT_PUBLIC_SUPABASE_URL, ANON=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const admin=createClient(URL,process.env.SUPABASE_SECRET_KEY);
const results=[]; const rec=(name,ok,detail='')=>{results.push({name,ok});console.log((ok?'PASS ':'FAIL ')+name+(detail?'  — '+detail:''))};
(async()=>{
  const mk=async(tag)=>{const email=`rlstest.${tag}.${Date.now()}@example.com`,password='Rls#Test2026x';
    const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true}); if(error) throw error;
    const c=createClient(URL,ANON); const {error:e2}=await c.auth.signInWithPassword({email,password}); if(e2) throw e2;
    return {id:data.user.id,email,client:c};};
  const A=await mk('a'), B=await mk('b');
  try{
    // seed victim data for A via service role
    const {data:set}=await admin.from('question_sets').select('id').eq('status','published').limit(1).single();
    const {data:att}=await admin.from('attempts').insert({user_id:A.id,set_id:set.id,status:'submitted',score:5,max_score:10,percentage:50,submitted_at:new Date().toISOString()}).select().single();
    const {data:q}=await admin.from('questions').select('id').limit(1).single();
    await admin.from('attempt_answers').insert({attempt_id:att.id,question_id:q.id});
    await admin.from('user_bookmarks').insert({user_id:A.id,question_id:q.id});
    await admin.from('notifications').insert({user_id:A.id,type:'t',title:'secret A'});
    await admin.from('xp_events').insert({user_id:A.id,amount:10,reason:'test'}).then(r=>r,()=>{});
    const B_=B.client;

    // 1. cross-user reads (expect zero rows)
    for (const [t,col,val] of [['attempts','user_id',A.id],['attempt_answers','attempt_id',att.id],['user_bookmarks','user_id',A.id],['notifications','user_id',A.id],['xp_events','user_id',A.id],['user_mistakes','user_id',A.id]]) {
      const {data,error}=await B_.from(t).select('*').eq(col,val); rec(`B cannot read A's ${t}`, !error && data.length===0, error?error.message:`${data.length} rows`);
    }
    // 2. own reads work (sanity: policies not just blocking everything)
    const {data:ownProf}=await B_.from('profiles').select('id,role').eq('id',B.id); rec('B can read own profile', ownProf?.length===1);
    // 3. profile exposure of others
    const {data:otherProf}=await B_.from('profiles').select('*').eq('id',A.id);
    rec("B cannot read A's private profile (email/dob/phone)", !otherProf||otherProf.length===0, (otherProf?.length||0)+' rows');
    const {data:pub}=await B_.from('public_profiles').select('*').eq('id',A.id);
    rec('B can read A via public_profiles (safe columns only)', pub?.length===1 && !('email' in pub[0]) && !('dob' in pub[0]) && !('phone' in pub[0]), pub?.[0]?Object.keys(pub[0]).join(','):'none');
    const {data:anonPub}=await createClient(URL,ANON).from('public_profiles').select('*').limit(1);
    rec('anonymous cannot read public_profiles', !anonPub||anonPub.length===0);
    // 4. privilege escalation
    const {data:esc}=await B_.from('profiles').update({role:'admin'}).eq('id',B.id).select('role');
    const {data:chk}=await admin.from('profiles').select('role').eq('id',B.id).single();
    rec('B cannot self-promote to admin', chk.role!=='admin', 'role now = '+chk.role);
    const {data:xpEsc}=await B_.from('profiles').update({xp:999999}).eq('id',B.id).select('xp');
    const {data:chk2}=await admin.from('profiles').select('xp').eq('id',B.id).single();
    rec('B cannot self-edit XP', (chk2.xp??0)!==999999, 'xp now = '+chk2.xp);
    // 5. tampering with others
    const {data:upd}=await B_.from('attempts').update({score:999}).eq('id',att.id).select();
    rec("B cannot modify A's attempt", !upd||upd.length===0);
    const {error:insN}=await B_.from('notifications').insert({user_id:A.id,type:'x',title:'spoof'});
    rec('B cannot send notifications to A', !!insN, insN?.message);
    const {error:insA}=await B_.from('attempts').insert({user_id:A.id,set_id:set.id,status:'submitted',score:10,max_score:10,percentage:100});
    rec('B cannot create attempts as A', !!insA, insA?.message);
    // 6. own attempt score tampering
    const {data:mine}=await admin.from('attempts').insert({user_id:B.id,set_id:set.id,status:'in_progress'}).select().single();
    const {data:selfScore}=await B_.from('attempts').update({score:10,max_score:10,percentage:100,status:'evaluated'}).eq('id',mine.id).select();
    const {data:chk3}=await admin.from('attempts').select('score,status,percentage').eq('id',mine.id).single();
    rec('B cannot write own score/status directly (must go through submit_attempt)', chk3.status!=='evaluated'&&chk3.score!==10, JSON.stringify(chk3));
    // 6b. legitimate submit flow still works
    const {data:qs}=await admin.from('set_questions').select('question_id').eq('set_id',set.id).limit(2);
    const {data:mine2,error:me2}=await B_.from('attempts').insert({user_id:B.id,set_id:set.id,status:'in_progress'}).select().single();
    rec('B can start a normal attempt', !me2, me2?.message);
    if(mine2){ const {error:se}=await B_.from('attempt_answers').insert(qs.map(x=>({attempt_id:mine2.id,question_id:x.question_id}))); rec('B can seed attempt answers', !se, se?.message);
      const {error:ue}=await B_.from('attempt_answers').upsert({attempt_id:mine2.id,question_id:qs[0].question_id,selected_option_ids:[],is_bookmarked:true},{onConflict:'attempt_id,question_id'}); rec('B can save an answer (upsert)', !ue, ue?.message);
      const {data:sub,error:sbe}=await B_.rpc('submit_attempt',{p_attempt_id:mine2.id}); rec('submit_attempt still works for B', !sbe, sbe?.message||JSON.stringify(sub).slice(0,80));
      const {data:after}=await admin.from('attempts').select('status').eq('id',mine2.id).single(); rec('attempt is graded server-side after submit', after.status==='evaluated'||after.status==='submitted', after.status); }
    // 7. staff-only tables
    for (const t of ['audit_logs','contact_messages','qr_login_requests']) {
      const {data,error}=await B_.from(t).select('*').limit(1); rec(`B cannot read ${t}`, !error&&data.length===0, error?error.message:`${data.length} rows`);
    }
    // 8. answers leak
    const {data:opts,error:oe}=await B_.from('question_options').select('*').limit(1);
    console.log('   question_options readable by student:', oe?('no ('+oe.message+')'):(opts.length+' rows; columns: '+(opts[0]?Object.keys(opts[0]).join(','):'-')));
    const {data:drafts}=await B_.from('question_sets').select('id').neq('status','published').limit(1); rec('B cannot see unpublished sets', !drafts||drafts.length===0, (drafts?.length||0)+' rows');
    const {data:dq}=await B_.from('questions').select('id').neq('status','published').limit(1); rec('B cannot see unpublished questions', !dq||dq.length===0, (dq?.length||0)+' rows');
    // 9. anon
    const anon=createClient(URL,ANON);
    for (const t of ['profiles','attempts','notifications','contact_messages']) {
      const {data,error}=await anon.from(t).select('*').limit(1); rec(`anonymous cannot read ${t}`, !error&&data.length===0, error?error.message:`${data.length} rows`);
    }
    await admin.from('attempts').delete().eq('user_id',A.id); await admin.from('attempts').delete().eq('user_id',B.id);
  } finally {
    await admin.auth.admin.deleteUser(A.id); await admin.auth.admin.deleteUser(B.id);
  }
  const f=results.filter(r=>!r.ok); console.log(`\n${results.length-f.length}/${results.length} passed`); if(f.length) console.log('FAILED:',f.map(x=>x.name));
})().catch(e=>{console.error('ERR',e);process.exit(1)});
