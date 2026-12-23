// Skills to suggest first for a job in each field (JOB_CATEGORIES), so an accountant's post doesn't start with Python.
// Named like the skills job seekers pick (HARD_SKILLS and SOFT_SKILLS in lib/options), so the two match up.
export const SKILLS_BY_FIELD: Record<string, string[]> = {
  Accounting: ["Accounting", "Bookkeeping", "Microsoft Excel", "Financial analysis", "Budgeting", "Payroll", "Data entry"],
  Finance: ["Financial analysis", "Budgeting", "Microsoft Excel", "Accounting", "Data analysis"],
  Sales: ["Sales", "Customer service", "CRM software", "Negotiation", "Communication", "Microsoft Office"],
  Marketing: ["Digital marketing", "Social media marketing", "SEO", "Content writing", "Copywriting", "Graphic design", "Data analysis"],
  "Human Resources": ["Recruitment", "HR administration", "Payroll", "Microsoft Office", "Communication"],
  Administration: ["Microsoft Office", "Data entry", "Microsoft Excel", "Organization", "Communication", "Translation"],
  "Customer Service": ["Customer service", "Communication", "CRM software", "Problem solving", "Microsoft Office"],
  "IT & Software": ["SQL", "Python", "JavaScript", "TypeScript", "React", "Node.js", "Networking", "Cybersecurity", "IT support"],
  Engineering: ["AutoCAD", "Revit", "Civil engineering", "Electrical engineering", "Mechanical engineering", "HSE (health & safety)", "Quality control"],
  Operations: ["Project management", "Quality control", "Inventory management", "Microsoft Excel", "HSE (health & safety)"],
  "Logistics & Supply Chain": ["Logistics", "Supply chain management", "Inventory management", "Procurement", "Microsoft Excel"],
  Procurement: ["Procurement", "Supply chain management", "Negotiation", "Inventory management", "Microsoft Excel"],
  Legal: ["Legal research", "Contract drafting", "Translation", "Communication", "Microsoft Office"],
  "Medical & Healthcare": ["Nursing", "First aid", "Pharmacy", "Laboratory skills", "Communication"],
  "Teaching & Training": ["Teaching", "Curriculum design", "Communication", "Translation", "Microsoft Office"],
  "Project Management": ["Project management", "Budgeting", "Microsoft Excel", "Leadership", "Communication"],
  "Design & Creative": ["Graphic design", "Adobe Photoshop", "Adobe Illustrator", "UI/UX design", "Video editing"],
  Management: ["Leadership", "Project management", "Budgeting", "Financial analysis", "Communication"],
}
