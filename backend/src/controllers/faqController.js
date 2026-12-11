const asyncHandler = require('../utils/asyncHandler');
const faqService = require('../services/faqService');

const createFaq = asyncHandler(async (req, res) => {
  const faq = await faqService.createFAQ(req.body);
  res.status(201).json({
    success: true,
    message: 'FAQ created successfully',
    faq,
  });
});

const getFaqs = asyncHandler(async (req, res) => {
  const faqs = await faqService.listFAQs(req.query);
  res.status(200).json({
    success: true,
    faqs,
  });
});

const updateFaq = asyncHandler(async (req, res) => {
  const faq = await faqService.updateFAQ(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'FAQ updated successfully',
    faq,
  });
});

const deleteFaq = asyncHandler(async (req, res) => {
  await faqService.deleteFAQ(req.params.id);
  res.status(200).json({
    success: true,
    message: 'FAQ deleted successfully',
  });
});

module.exports = {
  createFaq,
  getFaqs,
  updateFaq,
  deleteFaq,
};
