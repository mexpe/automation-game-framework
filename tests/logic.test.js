import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success,failure} from "../core/actions.js";
import {LogicEngine} from "../core/logic.js";
const ref=x=>({$ref:x}),op=(x,...args)=>({$op:x,args});
function run(body,output,options){const e=new LogicEngine(new ActionEngine());e.register({id:"p",parameters:[],body,output});return e.run("p",{}, {},options);}
test("set and arithmetic",()=>assert.equal(run([{type:"set",name:"x",value:op("add",2,3)}],ref("x")).value,5));
test("if else",()=>assert.equal(run([{type:"if",condition:false,then:[],else:[{type:"set",name:"x",value:2}]}],ref("x")).value,2));
test("repeat",()=>assert.equal(run([{type:"set",name:"x",value:0},{type:"repeat",count:3,body:[{type:"set",name:"x",value:op("add",ref("x"),1)}]}],ref("x")).value,3));
test("while",()=>assert.equal(run([{type:"set",name:"x",value:0},{type:"while",condition:op("lt",ref("x"),4),body:[{type:"set",name:"x",value:op("add",ref("x"),1)}]}],ref("x")).value,4));
test("infinite empty loop bounded",()=>assert.equal(run([{type:"while",condition:true,body:[]}],null,{maxSteps:10}).steps,10));
test("short circuit",()=>assert.equal(run([],op("and",false,ref("missing"))).value,false));
test("invalid repeat",()=>assert.equal(run([{type:"repeat",count:-1,body:[]}]).ok,false));
test("call with isolated variables and return",()=>{const e=new LogicEngine(new ActionEngine());e.register({id:"child",parameters:["x"],body:[],output:op("mul",ref("x"),2)});e.register({id:"parent",parameters:["x"],body:[{type:"call",program:"child",params:{x:ref("x")},saveAs:"y"}]});assert.deepEqual(e.run("parent",{},{x:3}).value,{x:3,y:6});});
test("recursion bounded",()=>{const e=new LogicEngine(new ActionEngine());e.register({id:"p",parameters:[],body:[{type:"call",program:"p"}]});assert.equal(e.run("p",{},{},{maxDepth:3}).ok,false);});
test("action result and failure",()=>{const a=new ActionEngine();a.register({id:"ok",parse:success,check:()=>success(null),execute:(c,p)=>success(p)});a.register({id:"bad",parse:success,check:()=>failure("BLOCKED","blocked"),execute:()=>success(null)});const e=new LogicEngine(a);e.register({id:"p",parameters:[],body:[{type:"action",action:"ok",input:7,saveAs:"x"}],output:ref("x")});e.register({id:"q",parameters:[],body:[{type:"action",action:"bad"}]});assert.equal(e.run("p",{}).value,7);assert.equal(e.run("q",{}).code,"BLOCKED");});
