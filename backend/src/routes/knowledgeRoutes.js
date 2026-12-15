const express = require('express');
const mongoose = require('mongoose');
const Resource = require('../models/KnowledgeResource');
const auth = require('../middlewares/authMiddleware');
const multer = require('multer');
const path = require('path');
const { TextDecoder } = require('util');
const router = express.Router();
router.use(auth);

router.get('/', async (req, res) => {
  try { res.json({ resources: await Resource.find({ user: req.user._id }).select('-fileData').sort({ createdAt: -1 }) }); }
  catch { res.status(500).json({ message: 'Unable to load resources' }); }
});

router.get('/practice-files', async (req, res) => {
  try {
    const files = await Resource.find({ user: req.user._id, type: 'file', content: { $gt: '' } })
      .select('title topic fileName').sort({ createdAt: -1 }).lean();
    res.json({ files });
  } catch {
    res.status(500).json({ message: 'Unable to load practice files' });
  }
});

router.post('/', async (req, res) => {
  const { title, topic, type, content = '', url = '' } = req.body;
  if (!title?.trim() || !topic?.trim() || !['note', 'link'].includes(type)) return res.status(400).json({ message: 'Title, topic and type are required' });
  if (type === 'note' && !content.trim()) return res.status(400).json({ message: 'Add some note content' });
  if (type === 'link') {
    try { if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error(); }
    catch { return res.status(400).json({ message: 'Enter a valid link' }); }
  }
  try { res.status(201).json({ resource: await Resource.create({ user: req.user._id, title, topic, type, content, url: type === 'link' ? url : '' }) }); }
  catch (error) { res.status(400).json({ message: error.message }); }
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  callback(null, ['.txt', '.md', '.csv', '.pdf', '.docx'].includes(extension));
} }).single('file');

router.post('/upload', (req, res, next) => upload(req, res, (error) => {
  if (error) return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'File must be 5 MB or smaller' : error.message });
  next();
}), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a TXT, Markdown, CSV, PDF or DOCX file' });
  const title = String(req.body.title || path.parse(req.file.originalname).name).trim();
  const topic = String(req.body.topic || '').trim();
  if (!title || !topic || title.length > 160 || topic.length > 100 || req.file.originalname.length > 255) return res.status(400).json({ message: 'Check the title, topic and file name lengths' });
  try {
    const extension = path.extname(req.file.originalname).toLowerCase();
    if (extension === '.pdf' && req.file.buffer.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ message: 'The file is not a valid PDF' });
    if (extension === '.docx' && req.file.buffer.subarray(0, 2).toString() !== 'PK') return res.status(400).json({ message: 'The file is not a valid DOCX' });
    const usage = await Resource.aggregate([{ $match: { user: req.user._id, type: 'file' } }, { $group: { _id: null, bytes: { $sum: '$fileSize' }, count: { $sum: 1 } } }]);
    if ((usage[0]?.bytes || 0) + req.file.size > 50 * 1024 * 1024 || (usage[0]?.count || 0) >= 30) return res.status(413).json({ message: 'Knowledge Hub allows up to 30 files and 50 MB per account' });
    let content = '';
    let pages = [];
    if (['.txt', '.md', '.csv'].includes(extension)) content = new TextDecoder('utf-8', { fatal: true }).decode(req.file.buffer);
    else if (extension === '.docx') content = (await require('mammoth').extractRawText({ buffer: req.file.buffer })).value;
    else if (extension === '.pdf') {
      const { PDFParse } = require('pdf-parse');
      const parser = new PDFParse({ data: req.file.buffer });
      try {
        const parsed = await parser.getText();
        content = parsed.text;
        pages = (parsed.pages || []).map((page, index) => ({
          page: Number(page.num) || index + 1,
          text: String(page.text || '').replace(/\u0000/g, '').trim(),
        })).filter((page) => page.text).slice(0, 300);
      } finally { await parser.destroy(); }
    }
    content = content.replace(/\u0000/g, '').trim();
    if (!content) return res.status(400).json({ message: 'No readable text found in this file. Scanned PDFs need OCR before upload.' });
    const resource = await Resource.create({ user: req.user._id, title: title.slice(0, 160), topic: topic.slice(0, 100), type: 'file', content: content.slice(0, 20000), pages, fileName: path.basename(req.file.originalname).slice(0, 255), fileMime: req.file.mimetype, fileSize: req.file.size, fileData: req.file.buffer });
    const safeResource = resource.toObject(); delete safeResource.fileData;
    res.status(201).json({ resource: safeResource });
  } catch (error) { res.status(400).json({ message: 'Could not read this file. Check that it is a valid document.' }); }
});

router.get('/:id/file', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid resource ID' });
  try {
    const resource = await Resource.findOne({ _id: req.params.id, user: req.user._id }).select('+fileData');
    if (!resource || resource.type !== 'file' || !resource.fileData) return res.status(404).json({ message: 'File not found' });
    const previewPdf = req.query.view === '1' && path.extname(resource.fileName).toLowerCase() === '.pdf';
    res.set('Content-Type', previewPdf ? 'application/pdf' : 'application/octet-stream');
    res.set('X-Content-Type-Options', 'nosniff');
    const asciiName = resource.fileName.replace(/[^\x20-\x7E]|["\\]/g, '_');
    res.set('Content-Disposition', `${previewPdf ? 'inline' : 'attachment'}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(resource.fileName)}`);
    res.send(resource.fileData);
  } catch { res.status(500).json({ message: 'Unable to download file' }); }
});

router.patch('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid resource ID' });
  try {
    const resource = await Resource.findOne({ _id: req.params.id, user: req.user._id });
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    const title = String(req.body.title || '').trim();
    const topic = String(req.body.topic || '').trim();
    if (!title || !topic || title.length > 160 || topic.length > 100) return res.status(400).json({ message: 'Enter a title and topic within the allowed length' });
    resource.title = title;
    resource.topic = topic;
    if (resource.type === 'note') {
      const content = String(req.body.content || '').trim();
      if (!content || content.length > 20000) return res.status(400).json({ message: 'Note content is required and must be under 20,000 characters' });
      resource.content = content;
    } else if (resource.type === 'link') {
      const url = String(req.body.url || '').trim();
      try { if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error(); }
      catch { return res.status(400).json({ message: 'Enter a valid link' }); }
      resource.url = url;
      resource.content = String(req.body.content || '').slice(0, 20000);
    }
    await resource.save();
    const safeResource = resource.toObject(); delete safeResource.fileData;
    res.json({ resource: safeResource });
  } catch { res.status(500).json({ message: 'Unable to update resource' }); }
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid resource ID' });
  try {
    const resource = await Resource.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json({ message: 'Resource deleted' });
  } catch { res.status(500).json({ message: 'Unable to delete resource' }); }
});
module.exports = router;
