import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nextSurveyState } from '../feedback/satisfaction.mjs';
const source = await readFile(new URL('../functions/api/feedback.js', import.meta.url), 'utf8');
const { onRequest } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const env = {
  FEEDBACK_FEISHU_WEBHOOK_URL: 'https://open.feishu.cn/open-apis/bot/v2/hook/synthetic-test',
  FEEDBACK_FEISHU_SIGNING_SECRET: 'synthetic-signing-key',
  FEEDBACK_TURNSTILE_SITE_KEY: 'synthetic-site-key',
  FEEDBACK_TURNSTILE_SECRET: 'synthetic-secret'
};
const valid = { kind:'satisfaction', tool:'calculator', rating:0, message:'', email:'', token:'mock-token' };
function request(body, origin='https://balatrocalc.com') {
  return new Request('https://balatrocalc.com/api/feedback', {method:'POST', headers:{Origin:origin,'Content-Type':'application/json'}, body: JSON.stringify(body)});
}
test('third completed action triggers, cooldown suppresses until expiry', () => {
  let state = nextSurveyState({}, 100);
  assert.equal(state.eligible, false);
  state = nextSurveyState(state, 100); assert.equal(state.eligible, false);
  state = nextSurveyState(state, 100); assert.equal(state.eligible, true);
  assert.equal(nextSurveyState(state, 100).count, 3);
  assert.deepEqual(nextSurveyState({until:200,count:3},100), {count:0,until:200,eligible:false});
  assert.equal(nextSurveyState({until:200,count:0},201).count,1);
});
test('surveys keep 0 and 5, need no contact, include explicit tool and suggestion; preserve old feedback', async () => {
  const calls = [];
  const old = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({url,body:JSON.parse(options.body)});
      return Response.json(url.includes('siteverify') ? {success:true,action:'feedback',hostname:'balatrocalc.com'} : {code:0});
    };
    let res = await onRequest({request:request(valid),env});
    assert.deepEqual(await res.json(), {ok:true});
    assert.equal(calls.length,2);
    let msg = calls[1].body;
    assert.equal(msg.content.post.zh_cn.title,'BalatroCalc 用户需求调查');
    assert.match(JSON.stringify(msg),/需求满足度：0\/5/);
    assert.match(JSON.stringify(msg),/分数计算器/);
    assert.match(JSON.stringify(msg),/未填写（匿名反馈）/);
    assert.ok(msg.timestamp && msg.sign);
    res = await onRequest({request:request({...valid,tool:'seed_analyzer',rating:5,message:'Show more details',email:'visitor@example.test'}),env});
    assert.equal(res.status,200);
    assert.match(JSON.stringify(calls[3].body),/种子分析器/);
    assert.match(JSON.stringify(calls[3].body),/5\/5/);
    assert.match(JSON.stringify(calls[3].body),/Show more details/);
    assert.match(JSON.stringify(calls[3].body),/visitor@example.test/);
    res = await onRequest({request:request({email:'visitor@example.test',message:'Existing feedback',token:'mock-token'}),env});
    assert.equal(res.status,200);
    assert.equal(calls[5].body.content.post.zh_cn.title,'BalatroCalc 网站反馈');
    assert.equal((await onRequest({request:request({email:'',message:'Existing feedback',token:'mock-token'}),env})).status,400);
    const before = calls.length;
    for(const body of [{...valid,rating:-1},{...valid,rating:6},{...valid,rating:'5'},{...valid,rating:1.5},{...valid,rating:null},{...valid,tool:'unknown'},{...valid,email:'bad'},{...valid,message:'a'.repeat(2001)},{...valid,email:5}]) {
      assert.equal((await onRequest({request:request(body),env})).status,400);
    }
    assert.equal((await onRequest({request:request(valid,'https://wrong.example'),env})).status,403);
    assert.equal(calls.length,before);
    globalThis.fetch = async url => Response.json(url.includes('siteverify') ? {success:false} : {code:0});
    assert.equal((await onRequest({request:request(valid),env})).status,403);
    globalThis.fetch = async url => Response.json(url.includes('siteverify') ? {success:true,action:'feedback',hostname:'balatrocalc.com'} : {code:1});
    assert.equal((await onRequest({request:request(valid),env})).status,502);
  } finally { globalThis.fetch = old; }
});
