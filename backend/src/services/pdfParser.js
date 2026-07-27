const pdfParse = require('pdf-parse');

class PdfParseError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PdfParseError';
    this.statusCode = 400;
  }
}

/**
 * Extract text from a PDF buffer.
 * @param {Buffer} buffer - PDF file buffer
 * @returns {Promise<string>} extracted text
 */
async function extractTextFromPdf(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new PdfParseError('PDF buffer is empty.');
  }

  let data;
  try {
    data = await pdfParse(buffer);
  } catch (err) {
    if (err.message && err.message.includes('Password')) {
      throw new PdfParseError('PDF is password-protected and cannot be parsed.');
    }
    throw new PdfParseError(`Failed to parse PDF: ${err.message}`);
  }

  const text = (data.text || '').trim();
  if (text.length < 50) {
    throw new PdfParseError(
      'PDF appears to be image-based or contains no extractable text (less than 50 characters found). Please provide a text-based PDF or paste the content directly.'
    );
  }

  return text;
}

/**
 * Chunk text to a max token estimate (1 token ≈ 4 chars).
 * Returns the first N chars targeting ~12k tokens.
 */
function chunkForLLM(text, maxTokens = 12000) {
  const maxChars = maxTokens * 4;
  if (text.length <= maxChars) return text;
  // Try to break at a sentence boundary
  const truncated = text.slice(0, maxChars);
  const lastPeriod = truncated.lastIndexOf('.');
  return lastPeriod > maxChars * 0.8 ? truncated.slice(0, lastPeriod + 1) : truncated;
}

module.exports = { extractTextFromPdf, chunkForLLM, PdfParseError };
