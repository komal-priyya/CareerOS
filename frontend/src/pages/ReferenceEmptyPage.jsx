const copy = {
  Goals: 'Track your long-term targets and make consistent progress.',
  Projects: 'Turn your ideas into impact. Build, learn, and ship.',
  'Developer Growth': 'Track your coding journey.',
  'Knowledge Hub': 'Save, organize, and revisit the resources that help you grow.',
  'AI Mentor': 'Your career companion, always with you.',
};

export default function ReferenceEmptyPage({ title }) {
  return <div><div className="career-page-heading"><div><h1>{title}</h1><p>{copy[title]}</p></div></div><section className="career-empty-card"><h2>Nothing here yet</h2><p>This area is ready for its data and actions when that feature is added.</p></section></div>;
}
