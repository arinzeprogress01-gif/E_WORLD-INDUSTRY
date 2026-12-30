import * as trust from "../modules/trust/trust.service.js";
const respond=(res,message,data,status=200)=>res.status(status).json({success:true,message,data,requestId:res.req.requestId});
export async function listTrustRecords(req,res){return respond(res,"Trust records retrieved.",{records:await trust.listTrustRecords(req.auth.userId,req.query.subjectId)});}
export async function submitTrustClaim(req,res){return respond(res,"Trust claim submitted for review.",{record:await trust.submitTrustClaim(req.auth.userId,req.validatedBody)},201);}
export async function issueTrustRecord(req,res){return respond(res,"Verifiable trust record issued.",{record:await trust.issueTrustRecord(req.auth.userId,req.validatedBody)},201);}
export async function revokeTrustRecord(req,res){return respond(res,"Trust record revoked.",{record:await trust.revokeTrustRecord(req.auth.userId,req.params.recordId)});}

export async function reviewTrustClaim(req,res){return respond(res,"Trust claim reviewed.",{record:await trust.reviewTrustClaim(req.auth.userId,req.params.recordId,req.validatedBody.decision,req.validatedBody.issuerReference)});}
