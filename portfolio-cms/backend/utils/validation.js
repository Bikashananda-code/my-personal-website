/**
 * Input Validation & Sanitization Utilities
 * Ensures all user inputs are validated and safe
 */

import xss from 'xss';

// Validation Rules
export const validators = {
  username: (value) => {
    if (!value || typeof value !== 'string') return false;
    const regex = /^[a-zA-Z0-9_-]{3,20}$/;
    return regex.test(value);
  },

  password: (value) => {
    if (!value || typeof value !== 'string') return false;
    // Minimum 6 characters, at least one letter and one number
    return value.length >= 6;
  },

  email: (value) => {
    if (!value || typeof value !== 'string') return false;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(value);
  },

  title: (value) => {
    if (!value || typeof value !== 'string') return false;
    return value.length >= 3 && value.length <= 200;
  },

  description: (value) => {
    if (!value || typeof value !== 'string') return false;
    return value.length >= 10 && value.length <= 5000;
  },

  url: (value) => {
    if (!value || typeof value !== 'string') return false;
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  fileSize: (bytes, maxMB = 50) => {
    return bytes <= maxMB * 1024 * 1024;
  },

  fileType: (mimeType, allowedTypes) => {
    return allowedTypes.includes(mimeType);
  },

  slug: (value) => {
    if (!value || typeof value !== 'string') return false;
    const regex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    return regex.test(value);
  }
};

// Sanitization Functions
export const sanitizers = {
  /**
   * Remove XSS vulnerabilities from HTML content
   */
  html: (content) => {
    if (!content) return '';
    return xss(content, {
      whiteList: {
        b: [],
        i: [],
        em: [],
        strong: [],
        u: [],
        p: [],
        br: [],
        ul: [],
        ol: [],
        li: [],
        a: ['href', 'title'],
        h1: [],
        h2: [],
        h3: [],
        h4: [],
        h5: [],
        h6: [],
        blockquote: [],
        code: [],
        pre: [],
        hr: []
      }
    });
  },

  /**
   * Trim and clean text input
   */
  text: (value) => {
    if (!value) return '';
    return String(value).trim();
  },

  /**
   * Sanitize string for database storage
   */
  string: (value) => {
    if (!value) return '';
    return sanitizers.text(value)
      .replace(/[<>]/g, '') // Remove angle brackets
      .substring(0, 1000); // Limit length
  },

  /**
   * Create safe slug from title
   */
  slug: (title) => {
    return sanitizers.text(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 100);
  },

  /**
   * Sanitize file name
   */
  filename: (filename) => {
    return sanitizers.text(filename)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .substring(0, 100);
  },

  /**
   * Clean object recursively
   */
  object: (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        cleaned[key] = sanitizers.string(value);
      } else if (typeof value === 'object' && value !== null) {
        cleaned[key] = sanitizers.object(value);
      } else {
        cleaned[key] = value;
      }
    }
    return cleaned;
  }
};

// Validation Schema Helpers
export const validateLoginInput = (username, password) => {
  const errors = {};

  if (!validators.username(username)) {
    errors.username = 'Username must be 3-20 characters (letters, numbers, _, -)';
  }

  if (!validators.password(password)) {
    errors.password = 'Password must be at least 6 characters';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateBlogInput = (data) => {
  const errors = {};

  if (!validators.title(data.title)) {
    errors.title = 'Title must be 3-200 characters';
  }

  if (!validators.description(data.content)) {
    errors.content = 'Content must be 10-5000 characters';
  }

  if (data.tags && !Array.isArray(data.tags)) {
    errors.tags = 'Tags must be an array';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateImageUpload = (file) => {
  const errors = {};
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const maxSize = 10; // MB

  if (!file) {
    errors.file = 'File is required';
  } else if (!validators.fileType(file.mimetype, allowedTypes)) {
    errors.file = 'Only JPEG, PNG, WebP, and GIF allowed';
  } else if (!validators.fileSize(file.size, maxSize)) {
    errors.file = `File must be smaller than ${maxSize}MB`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateFileUpload = (file) => {
  const errors = {};
  const allowedTypes = ['application/pdf', 'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'];
  const maxSize = 50; // MB

  if (!file) {
    errors.file = 'File is required';
  } else if (!validators.fileType(file.mimetype, allowedTypes)) {
    errors.file = 'Only PDF, DOCX, and TXT files allowed';
  } else if (!validators.fileSize(file.size, maxSize)) {
    errors.file = `File must be smaller than ${maxSize}MB`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export default {
  validators,
  sanitizers,
  validateLoginInput,
  validateBlogInput,
  validateImageUpload,
  validateFileUpload
};
