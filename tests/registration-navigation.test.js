import test from 'node:test';import assert from 'node:assert/strict';
import {safeReturnPath,memberReturnPath,accessPath,programLoginPath} from '../src/data/registrationNavigation.js';
test('sign-in, reset and signup preserve the selected program while clearing a previous standard-rate choice',()=>{
 const selected='/checkout?program=private-training-member&rates=standard#player';const expected='/checkout?program=private-training-member#player';
 assert.equal(memberReturnPath(selected),expected);
 for(const path of ['/login','/signup','/forgot-password'])assert.equal(new URL(accessPath(path,selected),'https://example.com').searchParams.get('next'),expected);
 assert.equal(new URL(programLoginPath({pathname:'/programs/individual-training/',search:'?rates=standard',hash:'#program-application'}),'https://example.com').searchParams.get('next'),'/programs/individual-training/#program-application');
 assert.equal(memberReturnPath(undefined),'/dashboard');
 for(const target of ['https://evil.example','//evil.example','/\\evil.example','/admin','/login','/programs/../../admin','/checkout\nlocation'])assert.equal(safeReturnPath(target),'/dashboard');
});
