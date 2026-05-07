/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║        CHORCHA EXAM API FETCHER & DECODER                   ║
 * ║  Paste this into Chrome DevTools Console on chorcha.net     ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * USAGE:
 *   1. Open https://mujib.chorcha.net/exam/<EXAM_ID>?teacher=null
 *   2. Open Chrome DevTools → Console (F12)
 *   3. Paste this entire script and press Enter
 *
 * HOW IT WORKS:
 *   - Fetches the JSON API using browser cookies (credentials: 'include')
 *   - Reads the x-chorcha-id from response headers (16-char key)
 *   - Decodes encoded question/A/B/C/D/E values using char subtraction
 *   - Prints decoded JSON to console + returns the full decoded data
 */

(async function chorchaFetch() {

  // ── 1. Determine Exam ID from current page URL ────────────────
  const urlMatch = window.location.href.match(/\/exam\/([^/?]+)/);
  const examId = urlMatch ? urlMatch[1] : 'UFv_q5iU_t';
  const apiUrl = `https://mujib.chorcha.net/exam/${examId}?teacher=null`;

  console.group('%c🔍 Chorcha API Fetcher', 'color:#00d4ff;font-size:16px;font-weight:bold;');
  console.log('%cFetching:', 'color:#aaa', apiUrl);

  // ── 2. Fetch with browser cookies (auto-included) ─────────────
  let response;
  try {
    response = await fetch(apiUrl, {
      method: 'GET',
      credentials: 'include',            // sends all cookies automatically
      headers: {
        'Accept': 'application/json'
      }
    });
  } catch (err) {
    console.error('❌ Fetch failed:', err);
    console.groupEnd();
    return null;
  }

  // ── 3. Capture response headers ───────────────────────────────
  const xChorchaId = response.headers.get('x-chorcha-id');
  const accessControlAllowCredentials = response.headers.get('access-control-allow-credentials');
  const accessControlExposeHeaders = response.headers.get('access-control-expose-headers');
  const contentType = response.headers.get('content-type');

  console.group('%c📋 Response Headers', 'color:#4caf50;font-weight:bold;');
  console.log('%c  Status:', 'color:#aaa', response.status, response.statusText);
  console.log('%c  content-type:', 'color:#aaa', contentType);
  console.log('%c  access-control-allow-credentials:', 'color:#aaa', accessControlAllowCredentials);
  console.log('%c  access-control-expose-headers:', 'color:#aaa', accessControlExposeHeaders);
  console.log('%c  x-chorcha-id (decode key):', 'color:#ff9800;font-weight:bold;', xChorchaId);
  console.groupEnd();

  if (!xChorchaId) {
    console.warn('⚠️  x-chorcha-id header not found — decoding will be skipped.');
  }

  // ── 4. Parse raw JSON ─────────────────────────────────────────
  let rawData;
  try {
    rawData = await response.json();
  } catch (err) {
    console.error('❌ JSON parse failed:', err);
    console.groupEnd();
    return null;
  }

  console.log('%c📦 Raw JSON response (encoded):', 'color:#aaa');
  console.log(JSON.parse(JSON.stringify(rawData)));   // pretty raw copy

  // ── 5. Decode function ────────────────────────────────────────
  //   Algorithm: each char → charCode − key[i % 16] (mod 65536)
  function decode(str, key) {
    if (str === null || str === undefined || str === '') return str;
    let result = '';
    for (let i = 0; i < str.length; i++) {
      const cp = str.charCodeAt(i);
      const kc = key.charCodeAt(i % key.length);
      result += String.fromCharCode((cp - kc + 65536) % 65536);
    }
    return result;
  }

  // ── 6. Deep-decode the data ───────────────────────────────────
  function decodeQuestion(q, key) {
    return {
      _id:      q._id,
      question: decode(q.question, key),
      A:        decode(q.A, key),
      B:        decode(q.B, key),
      C:        decode(q.C, key),
      D:        decode(q.D, key),
      E:        (q.E !== null && q.E !== undefined) ? decode(q.E, key) : q.E,
      type:     q.type,
      topic:    q.topic,
      meta:     q.meta,
      answer:   q.answer,
      tags:     q.tags,
      solution: decode(q.solution, key),
      subject:  q.subject,
      points:   q.points
    };
  }

  let decodedData = JSON.parse(JSON.stringify(rawData)); // deep clone

  if (xChorchaId && rawData.data && rawData.data.exam && rawData.data.exam.questions) {
    decodedData.data.exam.questions = rawData.data.exam.questions.map((item, idx) => {
      const decodedQ = decodeQuestion(item.q, xChorchaId);
      return { ...item, q: decodedQ, _questionIndex: idx + 1 };
    });
  }

  // ── 7. Print decoded output ───────────────────────────────────
  console.group('%c✅ DECODED JSON Response', 'color:#00e676;font-size:14px;font-weight:bold;');
  console.log(decodedData);
  console.groupEnd();

  // ── 8. Print question summary ─────────────────────────────────
  if (decodedData.data && decodedData.data.exam) {
    const questions = decodedData.data.exam.questions;
    console.group(`%c📝 Question Summary (${questions.length} questions)`, 'color:#ce93d8;font-weight:bold;');

    questions.forEach((item, i) => {
      const q = item.q;
      // Strip HTML tags for display
      const cleanQ = (q.question || '').replace(/<[^>]*>/g, '').trim().substring(0, 80);
      console.group(`%cQ${i + 1} [${q._id}] — Answer: %c${q.answer}`, 'color:#90caf9;', 'color:#ff9800;font-weight:bold;');
      console.log('%c  Question:', 'color:#aaa', cleanQ + (cleanQ.length >= 80 ? '...' : ''));
      if (q.A !== null) console.log('%c  A:', 'color:#ef9a9a', (q.A || '').replace(/<[^>]*>/g, '').trim());
      if (q.B !== null) console.log('%c  B:', 'color:#ef9a9a', (q.B || '').replace(/<[^>]*>/g, '').trim());
      if (q.C !== null) console.log('%c  C:', 'color:#ef9a9a', (q.C || '').replace(/<[^>]*>/g, '').trim());
      if (q.D !== null) console.log('%c  D:', 'color:#ef9a9a', (q.D || '').replace(/<[^>]*>/g, '').trim());
      if (q.E)          console.log('%c  E:', 'color:#ef9a9a', (q.E || '').replace(/<[^>]*>/g, '').trim());
      console.groupEnd();
    });

    console.groupEnd();
  }

  // ── 9. Print JSON string for easy copy ───────────────────────
  const jsonStr = JSON.stringify(decodedData, null, 2);
  console.group('%c📋 Full Decoded JSON (copy-able)', 'color:#ffcc02;font-weight:bold;');
  console.log(jsonStr);
  console.groupEnd();

  console.log('%c✔ Done! Data stored in window.__chorchaData', 'color:#00e676;font-weight:bold;');
  console.groupEnd();

  // Store globally for access in console
  window.__chorchaData = {
    key:         xChorchaId,
    rawResponse: rawData,
    decoded:     decodedData,
    decode:      decode   // expose the decode helper
  };

  return decodedData;

})();
