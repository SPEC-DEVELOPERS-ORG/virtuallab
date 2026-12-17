export const mockExperiments = [
  {
    id: "ohms-law",
    title: "Ohm's Law",
    subject: "Physics · Electricity",
    description:
      "Explore how voltage, current, and resistance work together in a simple circuit.",
    image: "/illustrations/ohms-law.svg",
    photo:
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=960&q=80",
    status: "in-progress",
    currentStep: "Build your first circuit",
    progress: 68,
    difficulty: "Beginner",
    gradeLevel: "Grade 9–10",
    duration: "25 min",
  },
  {
    id: "simple-pendulum",
    title: "Simple Pendulum",
    subject: "Physics · Motion",
    description:
      "Investigate how string length affects the period of a swinging pendulum.",
    image: "/illustrations/pendulum.svg",
    status: "completed",
    currentStep: "All steps complete",
    progress: 100,
    difficulty: "Beginner",
    gradeLevel: "Grade 9–10",
    duration: "20 min",
  },
  {
    id: "hookes-law",
    title: "Hooke's Law",
    subject: "Physics · Forces",
    description:
      "Measure how a spring stretches as you add weight, then find its spring constant.",
    image: "/illustrations/hookes-law.svg",
    status: "not-started",
    currentStep: "Ready to begin",
    progress: 0,
    difficulty: "Intermediate",
    gradeLevel: "Grade 10–12",
    duration: "30 min",
  },
];

export const mockRecentActivity = [
  {
    experimentId: "ohms-law",
    date: "Today, 9:42 AM",
    detail: "Circuit building · Step 3 of 5",
    status: "in-progress",
  },
  {
    experimentId: "simple-pendulum",
    date: "Yesterday, 3:18 PM",
    detail: "Completed all 4 steps",
    status: "completed",
  },
  {
    experimentId: "ohms-law",
    date: "12 Dec, 10:06 AM",
    detail: "Recorded voltage readings",
    status: "in-progress",
  },
];
