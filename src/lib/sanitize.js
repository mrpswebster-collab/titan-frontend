import DOMPurify from 'dompurify';

/**
 * Strips all HTML tags and returns sanitized plain text.
 * Safeguards against script tags, HTML entity injection, and XSS vectors.
 *
 * @param {any} dirty - Input string to sanitize
 * @returns {string} Sanitized plain text
 */
export function sanitizeText(dirty) {
  if (dirty === null || dirty === undefined) return '';
  let str = typeof dirty === 'string' ? dirty : String(dirty);

  // Recursively defang script tags & executable script contents
  let prev;
  do {
    prev = str;
    str = str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    str = str.replace(/<script\b[^>]*>/gi, '').replace(/<\/script>/gi, '');
  } while (str !== prev);

  // Strip style tags and contents
  str = str.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

  // Strip svg, iframe, object, embed tags so their inner text content is retained
  str = str.replace(/<\/?(?:svg|iframe|object|embed|applet)\b[^>]*>/gi, '');

  return DOMPurify.sanitize(str, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true
  }).trim();
}

/**
 * Sanitizes rich HTML content allowing only safe markup.
 * Strips executable scripts, frames, iframes, objects, forms, and inline event handlers.
 *
 * @param {any} dirtyHtml - Input HTML string
 * @param {object} customOptions - Additional DOMPurify configuration
 * @returns {string} Sanitized HTML string
 */
export function sanitizeHtml(dirtyHtml, customOptions = {}) {
  if (dirtyHtml === null || dirtyHtml === undefined) return '';
  const inputStr = typeof dirtyHtml === 'string' ? dirtyHtml : String(dirtyHtml);

  const defaultSafeOptions = {
    ALLOWED_TAGS: [
      'b', 'i', 'em', 'strong', 'span', 'p', 'br',
      'ul', 'ol', 'li', 'code', 'pre', 'h1', 'h2',
      'h3', 'h4', 'h5', 'h6', 'blockquote',
      'table', 'thead', 'tbody', 'tr', 'th', 'td'
    ],
    ALLOWED_ATTR: ['class', 'style', 'id', 'title'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'style', 'base'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur']
  };

  return DOMPurify.sanitize(inputStr, {
    ...defaultSafeOptions,
    ...customOptions
  });
}
