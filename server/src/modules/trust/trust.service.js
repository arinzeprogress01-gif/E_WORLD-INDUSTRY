import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import { TrustRecord } from "./trust.models.js";
import { config } from "../../config/app.config.js";
const id=value=>String(value?._id||value);
function isTrustedIssuer(userId){return config.trustedIssuerUserIds.includes(id(userId));}
export async function listTrustRecords(viewerId, subjectId) {
  const target=subjectId||id(viewerId);
  if(!mongoose.isValidObjectId(target)) throw new AppError("Member not found.",404,"MEMBER_NOT_FOUND");
  const isSelf=id(viewerId)===id(target);
  const query={subjectId:target,...(isSelf?{}:{visibility:"public",status:"verified"})};
  return TrustRecord.find(query).sort({createdAt:-1}).limit(100).populate("issuerId","username displayName").lean();
}
export async function submitTrustClaim(userId,input){
  return TrustRecord.create({...input,subjectId:userId,status:"pending"});
}
export async function issueTrustRecord(issuerId,input){
  if(!isTrustedIssuer(issuerId)) throw new AppError("This account is not authorised to issue trust records.",403,"TRUST_ISSUER_NOT_AUTHORISED");
  const subject=await User.findOne({_id:input.subjectId,status:"active"}).select("_id");
  if(!subject) throw new AppError("Credential subject not found.",404,"MEMBER_NOT_FOUND");
  return TrustRecord.create({...input,issuerId,subjectId:input.subjectId,status:"verified",issuedAt:new Date()});
}
export async function revokeTrustRecord(issuerId,recordId){
  const record=await TrustRecord.findOne({_id:recordId,issuerId,status:"verified"});
  if(!record) throw new AppError("Verified record not found or issuer mismatch.",404,"TRUST_RECORD_NOT_FOUND");
  record.status="revoked";record.revokedAt=new Date();await record.save();return record;
}

export async function reviewTrustClaim(issuerId,recordId,decision,issuerReference="") {
  if(!isTrustedIssuer(issuerId)) throw new AppError("This account is not authorised to review trust claims.",403,"TRUST_ISSUER_NOT_AUTHORISED");
  const record=await TrustRecord.findOne({_id:recordId,status:"pending"});
  if(!record) throw new AppError("Pending trust claim not found.",404,"TRUST_CLAIM_NOT_FOUND");
  record.issuerId=issuerId;record.issuerReference=issuerReference;record.status=decision;
  if(decision==="verified") record.issuedAt=new Date();
  await record.save();return record;
}
