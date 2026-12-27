// The PDF is our own file, so it sits in a plain iframe: browsers refuse to show PDFs in sandboxed ones.
const DocumentViewer = ({ windowData }) => {
  const url = windowData.appData?.url || '/resume.pdf';
  const name = windowData.appData?.fileName || url.split('/').pop();
  return (
    <div className="col" style={{ height: '100%', background: '#525659' }}>
      <div className="cmdbar"><a className="cmd-link" href={url} download={name}>Save a copy</a><a className="cmd-link" href={url} target="_blank" rel="noreferrer">Open in a new tab</a><a className="cmd-link" href="mailto:a.marufhossain619@gmail.com">E-mail me</a></div>
      <iframe src={`${url}#view=FitH`} title={name} className="grow" style={{ border: 0 }} />
    </div>
  );
};
export default DocumentViewer;
