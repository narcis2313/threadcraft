# Using ThreadCraft

## Write and generate

1. Write or paste into **Source text**, or choose **Load example**. The source panel shows character and word counts and an estimated post count based on the current settings. Loading the example over existing source text asks for confirmation and keeps the current output.
2. Choose a **Character limit** between 1 and 5,000. The default is 280. For **Numbering**, select **None**, **Beginning**, or **End**. Numbered posts can use `1/5` or `(1/5)`.
3. Select **Generate thread**. Source edits appear in the output when you regenerate. When you regenerate after editing, reordering, adding, or removing posts, confirm that the current thread may be replaced.

An error below the settings explains invalid limits or numbering that leaves no room for content.

## Edit and reorder

Write directly in a post. The text allowance shows the used count and how much space is left or exceeded. Numbering counts toward the limit and follows the post's current position. A blank post reserves space for its label. The editable field contains the body, and copy and export add the label to posts with text.

Use the up and down buttons to move a post one position. Tab to either button and press Enter or Space to reorder with the keyboard. Use **Add post** to append a blank post or **Remove** to delete a post. Threads longer than 30 posts have page controls above the post list.

## Copy and export

**Copy** copies one post. **Copy all** copies the current thread in order, with blank lines between posts. If the browser denies clipboard access, the app can offer the text in a manual copy dialog.

**Export** downloads the current posts as `threadcraft-thread.txt`, `threadcraft-thread.md`, or `threadcraft-thread.json`. Markdown uses one heading and a fenced text block per post. JSON includes the active configuration, raw and formatted bodies, position, and character count. Copying and exporting are available while you revise, so review over-limit indicators before sharing.

## Resume or clear a draft

The application saves the source, posts and order, character limit, numbering, theme, and whether the thread was manually changed. Open the same site in the same browser profile to resume it. If browser storage is blocked or full, the current workspace still works for the session. When another tab changes the saved record, the older workspace reports that saving has stopped. Copy the source and export any posts you want to keep before reloading it.

To remove the saved record and reset the workspace, choose **Settings → Clear saved data**, then confirm. Close or reload other tabs to discard their in-memory copies. Clipboard history and downloaded files can still contain earlier copies.
