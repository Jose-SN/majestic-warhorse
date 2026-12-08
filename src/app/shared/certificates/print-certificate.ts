export interface PrintableCertificate {
  learner: string;
  courseTitle: string;
  serial: string;
  issuedAt?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      default:
        return '&quot;';
    }
  });
}

/**
 * Open a printable certificate in a new window and trigger the print dialog
 * (the browser's "Save as PDF" doubles as the download). The window is a
 * standalone document, so it carries its own print styles rather than app tokens.
 */
export function printCertificate(cert: PrintableCertificate): void {
  const win = window.open('', '_blank', 'width=900,height=650');
  if (!win) {
    return;
  }
  const issued = cert.issuedAt
    ? new Date(cert.issuedAt).toLocaleDateString()
    : new Date().toLocaleDateString();
  win.document.write(`<!DOCTYPE html><html><head><title>Certificate</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; margin: 0; padding: 48px;
    color: #1f2937; }
  .cert { border: 8px double #b08d57; padding: 56px 48px; text-align: center; }
  .cert h1 { font-size: 34px; letter-spacing: 2px; margin: 0 0 8px; }
  .cert .sub { font-size: 15px; color: #6b7280; margin-bottom: 40px; }
  .cert .learner { font-size: 30px; margin: 24px 0 8px; }
  .cert .course { font-size: 20px; font-weight: bold; margin: 8px 0 32px; }
  .cert .meta { font-size: 13px; color: #6b7280; margin-top: 40px; }
</style></head><body onload="window.print()">
  <div class="cert">
    <h1>Certificate of Completion</h1>
    <div class="sub">This is to certify that</div>
    <div class="learner">${escapeHtml(cert.learner)}</div>
    <div class="sub">has successfully completed</div>
    <div class="course">${escapeHtml(cert.courseTitle)}</div>
    <div class="meta">Issued ${escapeHtml(issued)} &middot; Serial ${escapeHtml(cert.serial)}</div>
  </div>
</body></html>`);
  win.document.close();
}
