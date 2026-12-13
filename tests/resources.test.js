import {test} from "node:test";
import assert from "node:assert/strict";
import {ResourceEngine} from "../core/resources.js";
function setup(){const e=new ResourceEngine();e.add("a",100);e.add("b",20);e.transact([{type:"produce",inventory:"a",resource:"ore",amount:50}]);return e;}
const op=(type,amount,extra={})=>({type,inventory:"a",resource:"ore",amount,...extra});
test("production and consumption",()=>{const e=setup();assert.equal(e.transact([op("consume",10)]).ok,true);assert.equal(e.available("a","ore").value,40);});
test("transfer conserves stock",()=>{const e=setup();assert.equal(e.transact([op("transfer",10,{to:"b"})]).ok,true);assert.equal(e.available("b","ore").value,10);assert.equal(e.available("a","ore").value,40);});
test("capacity failure rolls back transfer",()=>{const e=setup();assert.equal(e.transact([op("transfer",30,{to:"b"})]).ok,false);assert.equal(e.available("a","ore").value,50);});
test("reservation prevents double spending",()=>{const e=setup();assert.equal(e.transact([op("reserve",40,{id:"r",owner:"x"})]).ok,true);assert.equal(e.available("a","ore").value,10);assert.equal(e.transact([op("consume",11)]).ok,false);});
test("release restores availability",()=>{const e=setup();e.transact([op("reserve",40,{id:"r",owner:"x"})]);assert.equal(e.transact([{type:"release",id:"r",owner:"x"}]).ok,true);assert.equal(e.available("a","ore").value,50);});
test("commit transfers reservation",()=>{const e=setup();e.transact([op("reserve",10,{id:"r",owner:"x"})]);assert.equal(e.transact([{type:"commit",id:"r",owner:"x",to:"b"}]).ok,true);assert.equal(e.available("a","ore").value,40);assert.equal(e.available("b","ore").value,10);});
test("wrong owner cannot release",()=>{const e=setup();e.transact([op("reserve",10,{id:"r",owner:"x"})]);assert.equal(e.transact([{type:"release",id:"r",owner:"y"}]).ok,false);assert.equal(e.available("a","ore").value,40);});
test("batch atomicity",()=>{const e=setup();assert.equal(e.transact([op("consume",10),op("consume",100)]).ok,false);assert.equal(e.available("a","ore").value,50);});
test("invalid quantities rejected",()=>{const e=setup();for(const n of [-1,0,1.5,Infinity])assert.equal(e.transact([op("produce",n)]).ok,false);});
test("failed commit preserves reservation",()=>{const e=setup();e.transact([op("reserve",30,{id:"r",owner:"x"})]);assert.equal(e.transact([{type:"commit",id:"r",owner:"x",to:"b"}]).ok,false);assert.equal(e.snapshot().reservations.length,1);});
