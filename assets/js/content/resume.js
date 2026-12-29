// The résumé, as it is shown on the site and as it can be downloaded (`pdf`).
//
// English only: every language of the site shows this text. It is the résumé's own wording.
// Do not translate, rephrase or correct it here; change the résumé, then this file, and
// compare the two with `node tools/check-resume.mjs --text <text export of the résumé>`.
// The only tidying allowed: single spaces, and " – " (en dash) in date ranges.
//
// This is the web version: no telephone number and no street address.
// tools/check-content.mjs refuses the file if either turns up.
//
//   name       as printed at the top of the résumé
//   contact    { label, text, href }: what is shown, and where it leads (mailto: or https:)
//   pdf        path of the file to download, from the root of the site
//   sections   in the order of the résumé; `title` in ordinary case
//
// An entry may have, in the order the résumé prints them:
//   marker     "i.", "ii.": the number before a title
//   title      plain text
//   subtitle   plain text: the degree, the institution, the level of an award
//   date       "Sep. 2022 – Jul. 2026"
//   text       a run of text that is not a bullet (the citation; a list of skills)
//   points     the bullets
//   project    id of the project on this site that the entry is about; the entry links to it
//              (see projectHash in assets/js/lib/resume.js)
//   link       an address outside the site
//
// `text` and each of `points` is a list of pieces: a plain string, or { text, bold: true } or
// { text, italic: true } where the résumé prints bold or italic. They are pieces of text,
// never markup: the page builds elements from them and sets their textContent.

export const RESUME = {
  name: "LIU Qiming",
  contact: [
    { label: "E-mail", text: "Quentinliu2004@gmail.com", href: "mailto:Quentinliu2004@gmail.com" },
    { label: "LinkedIn", text: "Qiming LIU", href: "https://www.linkedin.com/in/qiming-liu-528398390" },
  ],
  pdf: "assets/cv/Qiming-Liu-CV.pdf",
  sections: [
    {
      id: "education",
      title: "Education",
      entries: [
        {
          title: "Technical University of Munich (TUM Asia), Singapore",
          subtitle: "M.Sc. Aerospace Engineering",
          date: "Jul. 2026 – Jul. 2028 (expected)",
          points: [
            ["Key Modules: Aerodynamics, Structures and Materials, Flight Control System"],
            ["RAeS Student Membership, AIAA Membership"],
          ],
        },
        {
          title: "Shandong Jianzhu University, China",
          subtitle: "B.Eng. Mechanical and Electronic Engineering",
          date: "Sep. 2022 – Jul. 2026",
          points: [
            ["GPA: 86.39 / 100 (Ranked top 5%)"],
            ["Scholarship: China National Scholarship; Enterprise Scholarship of FESTO; First Prize Scholarship of Shandong Jianzhu University for two consecutive years"],
          ],
        },
      ],
    },
    {
      id: "publication",
      title: "Publication",
      entries: [
        {
          text: [{ text: "Q. Liu", bold: true }, ", L. Wang, W. Ma, Y. Zhao, “Study on Optimization Method for Fan Layout Based on Adaptive Genetic Algorithm,” ", { text: "The 2025 International Conference on Photon computing, Algorithm and Artificial Intelligence (PCAAI 2025)", italic: true }, ", 2025. ", { text: "EI Compendex Indexed.", bold: true }, " DOI: ", { text: "10.1117/12.3114524", bold: true }],
          project: "pcaai-2025",
          link: "https://doi.org/10.1117/12.3114524",
        },
      ],
    },
    {
      id: "research",
      title: "Research Experience & Current Projects",
      entries: [
        {
          marker: "i.",
          title: "Cooperative Payload Transport with Multiple UAVs",
          subtitle: "Technical University of Munich",
          date: "Sep. 2026 – Present",
          points: [
            ["Developing a MATLAB-based control system for cooperative four-UAV payload transport using state-space modeling."],
            ["Implementing model predictive control (MPC) to coordinate UAV motion and stabilize the suspended payload."],
          ],
        },
        {
          marker: "ii.",
          title: "Research Assistant – Full Aircraft Design for a Prototype eVTOL System",
          subtitle: "Chinese Academy of Sciences",
          date: "Jul. 2025 – Aug. 2025",
          points: [
            ["Modeled and simulated core control laws for attitude stabilization and altitude hold in MATLAB/Simulink."],
            ["Followed a Model-Based Design (MBD) workflow from plant modeling to closed-loop simulation."],
          ],
        },
        {
          marker: "iii.",
          title: "Modular Fixed-Wing UAV for Rapid Deployment",
          subtitle: "Undergraduate research project",
          date: "Dec. 2025 – Jul. 2026",
          points: [
            ["Led research on whole-aircraft modeling and multidisciplinary design optimization (MDO) for a modular reconnaissance UAV"],
            ["Responsible for structural design, functional module layout, and system integration"],
          ],
        },
        {
          marker: "iv.",
          title: "Dual-Laser Coordinated Additive Manufacturing System",
          subtitle: "Undergraduate research project",
          date: "Jan. 2025 – Jul. 2026",
          points: [
            ["Designed structural components in SolidWorks and analyzed key assemblies via COMSOL"],
            ["Built control system models in MATLAB Simulink incorporating position, speed, and current feedback loops"],
            ["Developed multi-sensor feedback strategies for precision forming"],
          ],
        },
        {
          marker: "v.",
          title: "CFD Modeling of Microclimate in Glass Greenhouses",
          subtitle: "Undergraduate research project",
          date: "Mar. 2023 – Aug. 2023",
          points: [
            ["Conducted 3D k-ε CFD simulations of coupled airflow and temperature fields using COMSOL Multiphysics"],
            ["Optimized fan number, position, height, and supply air speed and temperature with an adaptive genetic algorithm"],
            ["Visualized the simulated fields and co-authored an EI-indexed conference paper: ", { text: "Study on Optimization Method for Fan Layout Based on Adaptive Genetic Algorithm", italic: true }, ". ", { text: "Qiming L.", bold: true }, ", Lexi W., Wenteng M., Yanhua Z.*"],
          ],
          project: "pcaai-2025",
        },
      ],
    },
    {
      id: "experience",
      title: "Internships & Experiences",
      entries: [
        {
          marker: "i.",
          title: "Alignerr LLC",
          date: "Aug. 2026 – Present",
          points: [
            ["Developed and evaluated CFD-related AI tasks using OpenFOAM, focusing on simulation setup, technical validation, and engineering problem design for AI model training and assessment."],
          ],
        },
        {
          marker: "ii.",
          title: "Shandong Xiangyu Aviation Technology Service Co., Ltd.",
          date: "Mar. 2026 – Apr. 2026",
          points: [
            ["Studied B737 and A320 maintenance manuals, and participated in the inspection, repair, and overhaul of aircraft landing gear and wheel brake systems"],
            ["Assisted the department technical supervisor in alternative part design, 3D modeling, simulation, and technical documentation"],
          ],
        },
        {
          marker: "iii.",
          title: "Shandong Chenhe Intelligent Equipment Co., Ltd.",
          date: "Jan. 2025 – Mar. 2025",
          points: [
            ["Drafted process flow documents"],
            ["Developed MATLAB simulation programs for machine tools and test their performance"],
          ],
        },
        {
          marker: "iv.",
          title: "Jinan Qiongyue Information Technology Co., Ltd.",
          date: "Mar. 2023 – Mar. 2024",
          points: [
            ["Assisted in developing CFD solvers with OpenFOAM"],
            ["Processed simulation data via Python"],
          ],
        },
      ],
    },
    {
      id: "honors",
      title: "Honors & Awards",
      entries: [
        {
          title: "National Smart Car Competition",
          subtitle: "Provincial Third Prize",
          points: [
            ["Independently developed a self-balancing unicycle with an IMU, brushless flywheel motors, and a drive wheel"],
            ["Implemented three PID cascades (lateral balance, fore-aft balance and speed, heading) with loops at up to 500 Hz, and teach-and-repeat route following by dead reckoning from encoder odometry and gyro heading"],
          ],
          project: "unicycle",
        },
        {
          title: "MCM (Mathematical Contest in Modeling, USA)",
          subtitle: "Honorable Mention (Top Tier Award)",
          points: [
            ["Designed a weighted multi-objective model of sustainable tourism in Juneau, Alaska"],
            ["Fitted the weights of nine economic, environmental, and social variables with a GRU network, prioritized the spending of additional tax revenue with a greedy algorithm, and applied the model to two further destinations"],
          ],
          project: "mcm-2025",
        },
        {
          title: "APMCM (Asia-Pacific Mathematical Contest in Modeling)",
          subtitle: "Second Prize",
          points: [
            ["Modeled airflow and heat transfer in a greenhouse using COMSOL Multiphysics"],
            ["Applied an adaptive genetic algorithm to optimize the fan layout for energy efficiency"],
          ],
          project: "pcaai-2025",
        },
        {
          title: "National 3D CAD & Assembly Design Contest",
          subtitle: "Provincial Second Prize",
          points: [
            ["Reconstructed mechanical systems using SolidWorks and AutoCAD from 2D drawings"],
            ["Conducted assembly and part analysis for performance evaluation"],
          ],
        },
        {
          title: "National Statistical Modeling Contest",
          subtitle: "National Third Prize",
          points: [
            ["Applied deep learning and statistical analysis to monitor human fatigue in real-time"],
            ["Constructed physiological models and designed evaluation metrics using C and Visio"],
          ],
        },
        {
          title: "China National Undergraduate Mathematical Modeling Contest",
          subtitle: "Provincial Second Prize",
          points: [
            ["Developed a differential-equation model of 223 linked benches moving along an Archimedean spiral"],
            ["Formulated a geometric bench collision test and solved the constrained two-arc turnaround curve by SQP"],
          ],
          project: "cumcm-2024",
        },
        {
          title: "Chinese Mathematics Competition for College Students",
          subtitle: "National Third Prize",
          points: [
            ["Systematically reinforced core calculus theories and enhanced logical thinking as well as complex problem-analysis abilities through competition preparation and participation"],
          ],
        },
        {
          title: "National Undergraduate Electronic Design Contest",
          subtitle: "Provincial Third Prize",
          points: [
            ["Built a coaxial cable length measurement system using Multisim"],
            ["Responsible for schematic simulation and circuit performance testing"],
          ],
        },
      ],
    },
    {
      id: "skills",
      title: "Technical Skills",
      entries: [
        {
          title: "Programming Languages",
          text: ["C (Advanced), Python (Intermediate), MATLAB (Advanced), LaTeX (Advanced)"],
        },
        {
          title: "Software",
          text: ["SolidWorks, AutoCAD, Catia, OpenFOAM, ANSYS, Altium Designer, PLC, Simulink"],
        },
        {
          title: "Tools",
          text: ["Origin, EndNote, Visio, Profili, XFLR5, ImageJ"],
        },
        {
          title: "Languages",
          text: ["Chinese (native), English (IELTS: 6.5)"],
        },
      ],
    },
  ],
};
