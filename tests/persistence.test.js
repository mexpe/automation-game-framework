import {test} from "node:test";
import assert from "node:assert/strict";
import {PersistenceEngine} from "../core/persistence.js";
function setup(){let n=5;const p=new PersistenceEngine();p.register("world",{capture:()=>({n}),validate:v=>Number.isSafeInteger(v?.n)&&v.n>=0,restore:v=>{n=v.n;}});return {p,get:()=>n,set:v=>n=v};}
test("round trip",()=>{const {p,get,set}=setup();const saved=p.save();set(9);assert.equal(p.load(saved.value).ok,true);assert.equal(get(),5);});
test("invalid save leaves state intact",()=>{const {p,get}=setup();assert.equal(p.load('{"format":"agf","version":1,"modules":{"world":{"n":-1}}}').ok,false);assert.equal(get(),5);});
test("unsupported version",()=>{const {p}=setup();assert.equal(p.load('{"format":"agf","version":2,"modules":{}}').ok,false);});
test("malformed JSON",()=>{const {p}=setup();assert.equal(p.load("{").ok,false);});
test("rollback after adapter failure",()=>{const {p,get}=setup();let x=1;p.register("other",{capture:()=>x,validate:()=>true,restore:v=>{x=v;if(v===2)throw Error("bad");}});assert.equal(p.load(JSON.stringify({format:"agf",version:1,modules:{world:{n:9},other:2}})).ok,false);assert.equal(get(),5);assert.equal(x,1);});
