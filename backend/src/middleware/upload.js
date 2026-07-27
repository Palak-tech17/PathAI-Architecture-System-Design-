const multer = require('multer');

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(
      Object.assign(new Error('Only PDF files are accepted.'), {
        statusCode: 415,
        code: 'INVALID_FILE_TYPE',
      }),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// Multer error → friendly error
function handleMulterError(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'FILE_TOO_LARGE',
      message: `File exceeds the 15 MB size limit. Please upload a smaller PDF or paste the text directly.`,
    });
  }
  if (err.code === 'INVALID_FILE_TYPE') {
    return res.status(415).json({
      error: 'INVALID_FILE_TYPE',
      message: err.message,
    });
  }
  next(err);
}

module.exports = { upload, handleMulterError };
