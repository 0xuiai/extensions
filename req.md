
Build a professional Chrome extension that automates online quiz answering by detecting questions/options from the webpage and selecting answers automatically.

### Requirements

1. **DOM Extraction**

   * Launch the browser sub-agent.
   * Open the target website: `[]`
   * Extract accurate:

     * DOM paths
     * XPath
     * CSS selectors
   * Use these selectors for reliable automation.

2. **Quiz Detection**

   * Detect and capture:

     * Question text
     * Answer options
     * Next/submit buttons

3. **Answering Modes**
   Support two modes:

   #### A. JSON-Based Answering

   Use provided answer data:

   ```json
   [{ "1": "D", "2": "A" }]
   ```

   Match question number and automatically select the correct option.

   #### B. AI-Powered Answering

   If no answer JSON exists:

   * Use Gemini AI with `gemma-4-31b-it`
   * Send extracted question + options
   * AI returns only the correct option
   * Automatically select the returned answer

4. **Automation Flow**

   * Grab question
   * Extract options
   * Get answer (JSON or AI)
   * Select option
   * Move to next question
   * Scroll if needed
   * Repeat until quiz completion

5. **Performance Goals**

   * Fast question processing
   * Stable selector handling
   * Human-like interaction
   * Minimal UI delay
   * Error handling for dynamic pages

6. **Extension Quality**

   * Clean architecture
   * Modular codebase
   * Professional UI/logging
   * Chrome Manifest V3 compatible
   * Secure API handling for Gemini integration
