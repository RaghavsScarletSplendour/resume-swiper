import { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

function PdfViewer({ url }) {
  const [numPages, setNumPages] = useState(null);
  const [containerWidth, setContainerWidth] = useState(750);

  useEffect(() => {
    const update = () => {
      const el = document.querySelector('.resume-scroll');
      if (el) setContainerWidth(el.clientWidth - 32);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <Document
      file={url}
      onLoadSuccess={({ numPages }) => setNumPages(numPages)}
      loading={<div className="pdf-loading">Loading PDF…</div>}
      error={<div className="pdf-error">Failed to load PDF</div>}
      externalLinkTarget="_blank"
      externalLinkRel="noopener noreferrer"
    >
      {numPages && Array.from({ length: numPages }, (_, i) => (
        <Page
          key={i + 1}
          pageNumber={i + 1}
          width={containerWidth}
          renderAnnotationLayer={true}
          renderTextLayer={true}
          className="pdf-page"
        />
      ))}
    </Document>
  );
}

function DocxViewer({ url }) {
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(url)
      .then(r => r.arrayBuffer())
      .then(buf => import('mammoth').then(m => m.convertToHtml({ arrayBuffer: buf })))
      .then(result => import('dompurify').then(({ default: DOMPurify }) => {
        DOMPurify.addHook('afterSanitizeAttributes', (node) => {
          if (node.tagName === 'A') {
            node.setAttribute('target', '_blank');
            node.setAttribute('rel', 'noopener noreferrer');
          }
        });
        const clean = DOMPurify.sanitize(result.value, { ADD_ATTR: ['target'] });
        DOMPurify.removeHook('afterSanitizeAttributes');
        return clean;
      }))
      .then(clean => setHtml(clean))
      .catch(() => setError('Failed to load document'));
  }, [url]);

  if (error) return <div className="pdf-error">{error}</div>;
  if (!html) return <div className="pdf-loading">Converting document…</div>;

  return <div className="docx-content" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function ResumeViewer({ filename }) {
  const url = `/api/resume/${encodeURIComponent(filename)}`;
  const isPdf = /\.pdf$/i.test(filename);

  return (
    <div className="resume-scroll">
      {isPdf ? <PdfViewer url={url} /> : <DocxViewer url={url} />}
    </div>
  );
}
