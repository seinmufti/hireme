import type { JobInput } from "@/lib/types"

// Starting points for a new job post, by department (not a position): the employer picks one, writes the job
// title and edits the details. It fills the field, contract, core competencies and a general description.
// Where, deadline and salary are left for them to fill in.

type Template = Pick<JobInput, "category" | "contractType" | "skills" | "description"> & { department: string }

export const JOB_TEMPLATES: Template[] = [
  {
    department: "Finance",
    category: "Finance",
    contractType: "Full-time",
    skills: ["Accounting", "Financial Reporting", "Budgeting", "Microsoft Excel"],
    description:
      "Join our Finance department, which keeps the company's money in order.\n- Day-to-day bookkeeping, payments and reconciliations\n- Budgets, forecasts and monthly reports\n- Working with auditors, banks and the other departments",
  },
  {
    department: "Sales",
    category: "Sales",
    contractType: "Full-time",
    skills: ["Sales", "Negotiation", "Communication", "Customer Service"],
    description:
      "Join our Sales department, which brings in and grows our customers.\n- Finding new customers and looking after existing ones\n- Presenting our products and closing deals\n- Working towards the team's targets",
  },
  {
    department: "Marketing",
    category: "Marketing",
    contractType: "Full-time",
    skills: ["Digital Marketing", "Social Media", "Content Writing", "Communication"],
    description:
      "Join our Marketing department, which tells people who we are.\n- Campaigns online and offline\n- Content for our social media, website and events\n- Measuring what works and improving it",
  },
  {
    department: "Human Resources",
    category: "Human Resources",
    contractType: "Full-time",
    skills: ["Recruitment", "Communication", "Employee Relations", "Microsoft Office"],
    description:
      "Join our Human Resources department, which looks after our people.\n- Hiring and welcoming new colleagues\n- Contracts, records, leave and payroll matters\n- Training and a good place to work",
  },
  {
    department: "Administration",
    category: "Administration",
    contractType: "Full-time",
    skills: ["Microsoft Office", "Organization", "Communication", "Time Management"],
    description:
      "Join our Administration department, which keeps the office running.\n- Documents, schedules and correspondence\n- Supporting the managers and the other departments\n- Welcoming visitors and handling calls",
  },
  {
    department: "Customer Service",
    category: "Customer Service",
    contractType: "Full-time",
    skills: ["Customer Service", "Communication", "Problem Solving", "Patience"],
    description:
      "Join our Customer Service department, which helps our customers every day.\n- Answering questions by phone, chat and in person\n- Solving problems and following them up\n- Passing feedback on to the right team",
  },
  {
    department: "IT & Software",
    category: "IT & Software",
    contractType: "Full-time",
    skills: ["Problem Solving", "Teamwork", "Networking", "Software Development"],
    description:
      "Join our IT department, which builds and runs our systems.\n- Software, networks and devices the company relies on\n- Supporting colleagues with their technical needs\n- Keeping our systems and data safe",
  },
  {
    department: "Engineering",
    category: "Engineering",
    contractType: "Full-time",
    skills: ["AutoCAD", "Project Management", "Problem Solving", "Teamwork"],
    description:
      "Join our Engineering department, which plans and delivers our projects.\n- Designs, drawings and technical studies\n- Site work and quality checks\n- Working safely and to the standards",
  },
  {
    department: "Operations",
    category: "Operations",
    contractType: "Full-time",
    skills: ["Operations Management", "Organization", "Problem Solving", "Teamwork"],
    description:
      "Join our Operations department, which keeps the business running smoothly.\n- Planning and running daily work\n- Improving how things are done\n- Working closely with every other team",
  },
  {
    department: "Logistics & Supply Chain",
    category: "Logistics & Supply Chain",
    contractType: "Full-time",
    skills: ["Inventory Management", "Organization", "Teamwork", "Time Management"],
    description:
      "Join our Logistics department, which gets things where they need to be.\n- Stock, warehouses and deliveries\n- Working with suppliers and drivers\n- Accurate records and on-time shipments",
  },
  {
    department: "Legal",
    category: "Legal",
    contractType: "Full-time",
    skills: ["Contract Law", "Legal Research", "Attention to Detail", "Communication"],
    description:
      "Join our Legal department, which protects the company.\n- Contracts and agreements\n- Advice to the other departments\n- Making sure we follow the law",
  },
  {
    department: "Healthcare",
    category: "Medical & Healthcare",
    contractType: "Full-time",
    skills: ["Patient Care", "Communication", "Teamwork", "Attention to Detail"],
    description:
      "Join our medical team, which cares for our patients.\n- Patient care to a high standard\n- Working with doctors, nurses and staff\n- Accurate records and following procedures",
  },
]
