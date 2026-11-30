import HttpError from "../utils/HttpError.js";

function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  if (error.code === 11000) {
    return res.status(409).json({ error: "That username is already in use." });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: "The request contains invalid data." });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status === 413) {
    return res.status(413).json({ error: "Request body is too large." });
  }
  if (status >= 500) {
    console.error("Unhandled server error:", error.name);
    return res
      .status(status)
      .json({ error: "Something went wrong. Please try again." });
  }

  res.status(status).json({ error: "The request could not be processed." });
}

export default errorHandler;
