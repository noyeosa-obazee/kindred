import HttpError from "../utils/HttpError.js";

function requireAuth(req, _res, next) {
  if (!req.session.userId) {
    return next(new HttpError(401, "Please sign in to continue."));
  }
  next();
}

export default requireAuth;
