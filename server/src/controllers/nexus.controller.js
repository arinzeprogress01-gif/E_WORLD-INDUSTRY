import * as nexus from "../modules/nexus/nexus.service.js";
const respond=(res,message,data,status=200)=>res.status(status).json({success:true,message,data,requestId:res.req.requestId});
export async function createObject(req,res){return respond(res,"E-WORLD object created.",{object:await nexus.createObject(req.auth.userId,req.validatedBody)},201);}
export async function listObjects(req,res){return respond(res,"E-WORLD objects retrieved.",{objects:await nexus.listObjects(req.auth.userId,req.query.type)});}
export async function getObject(req,res){return respond(res,"E-WORLD object retrieved.",{object:await nexus.getObject(req.auth.userId,req.params.objectId)});}
export async function updateObject(req,res){return respond(res,"E-WORLD object updated.",{object:await nexus.updateObject(req.auth.userId,req.params.objectId,req.validatedBody)});}
export async function shareObject(req,res){return respond(res,"E-WORLD object shared.",await nexus.shareObject(req.auth.userId,req.params.objectId,req.validatedBody.userIds,req.validatedBody.permission));}
export async function getObjectEvents(req,res){return respond(res,"Object activity retrieved.",{events:await nexus.getObjectEvents(req.auth.userId,req.params.objectId)});}
