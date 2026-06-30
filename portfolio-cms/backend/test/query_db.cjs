const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, '..', 'data', 'chat.db');

function run() {
  const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
      console.error('Failed to open DB:', err.message);
      process.exit(1);
    }
  });

  const out = {};

  db.serialize(() => {
    db.all(`SELECT id, session_id, role, content, metadata, created_at FROM messages ORDER BY created_at DESC LIMIT 10`, (err, rows) => {
      if (err) {
        console.error('Messages query error:', err.message);
        out.messages = [];
      } else {
        out.messages = rows.map(r => {
          try {
            r.metadata = r.metadata ? JSON.parse(r.metadata) : null;
          } catch (e) {
            // leave metadata as string if parse fails
          }
          return r;
        });
      }

      db.all(`SELECT id, session_id, message_id, filename, stored_path, mime, size, uploaded_at FROM attachments ORDER BY uploaded_at DESC LIMIT 10`, (err2, rows2) => {
        if (err2) {
          console.error('Attachments query error:', err2.message);
          out.attachments = [];
        } else {
          out.attachments = rows2;
        }

        console.log(JSON.stringify(out, null, 2));
        db.close();
      });
    });
  });
}

run();
