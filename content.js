// Single source of truth for site content. Every design reads from window.SITE.
// Edit text here once and it updates in whichever design you deploy.
window.SITE = {
  name: 'Jebadiah Parillo',
  firstName: 'Jebadiah',
  lastName: 'Parillo',
  title: 'Controls Automation Engineer',
  location: 'Central New York',
  email: 'jebadiahparillo@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jebadiah-parillo',
  github: 'https://github.com/JebadiahParillo',
  resumeUrl: 'resume.pdf',
  tagline: 'PLC logic, embedded backends, and operator software for industrial machines.',
  summary:
    'Controls automation engineer at Wenger / JRC. I program Siemens PLCs in TIA Portal, build Qt C++/QML control apps and Python edge backends, and take systems from the schematic to field handover.',
  // Keywords recruiters search for. Shown near the top of every design.
  focus: ['Siemens TIA Portal PLCs', 'Qt C++ / QML control apps', 'Python on embedded Linux', 'UL 508A panel design'],
  skills: [
    { id: 'plc', label: 'PLC & automation', items: ['Siemens TIA Portal', 'SCL', 'Ladder Logic', 'CLICK PLC', 'KEB F6', 'SEW MOVI-B/C', 'Industrial Fieldbus', '24V Industrial I/O'] },
    { id: 'sw', label: 'Software', items: ['C++', 'Qt', 'QML', 'Python', '.NET', 'WPF', 'Java', 'SQL', 'React'] },
    { id: 'hw', label: 'Hardware & embedded', items: ['AC Induction Motor Control', 'Reversing Contactors', 'Microcontrollers', 'Industrial Sensors', 'Raspberry Pi'] },
    { id: 'design', label: 'Electrical design', items: ['AutoCAD Electrical', 'UL 508A', 'NFPA 70', 'SolidWorks', 'ESTA', 'ADA Compliance'] },
    { id: 'ops', label: 'Systems & deployment', items: ['Linux (Ubuntu/WSL)', 'Bash', 'PowerShell', 'Git', 'Docker', 'AWS EC2', 'Inno Setup'] },
  ],
  experience: [
    {
      company: 'Wenger / JRC', role: 'Controls Automation Engineer', start: 'May 2024', end: 'Present', current: true,
      points: [
        ['PLC automation', 'Programmed Siemens PLC projects in TIA Portal for industrial cabinets, engineering SCL and ladder-based load learning and sensing algorithms.'],
        ['Software & edge', 'Developed features for Qt C++/QML control apps, engineered Python backends for Ubuntu/Raspberry Pi, and maintained .NET WPF applications.'],
        ['Workflow automation', 'Created Bash and PowerShell scripts to automate HMI configurations and enforce kiosk mode on control system workstations.'],
        ['Commissioning', 'Led shop floor hardware/software integration and provided advanced escalation support for field engineers.'],
        ['Documentation', 'Integrated cross-functional processes and authored technical manuals to streamline engineer onboarding.'],
      ],
    },
    {
      company: 'Wenger / JRC', role: 'Controls Engineer', start: 'May 2023', end: 'May 2024',
      points: [
        ['Project lifecycle', 'Managed full-lifecycle control system projects from concept through final field handover.'],
        ['Drives & PLCs', 'Configured and troubleshot KEB F6, SEW MOVI-B/C, and Siemens/CLICK PLCs with industrial fieldbus.'],
        ['CAD design', 'Drafted electrical schematics in AutoCAD Electrical, standardized libraries, and ensured UL 508A and NFPA 70 compliance.'],
        ['Field debugging', 'Diagnosed safety systems, limit switches, and load cells; performed on-site deployment of PLC systems.'],
        ['Training', 'Conducted end-user training on complex systems and collaborated on R&D for next-gen products.'],
      ],
    },
    {
      company: 'IBM', role: 'Hardware Technical Support Intern', start: 'Jan 2023', end: 'May 2023',
      points: [
        ['Diagnostics', 'Developed Python scripts to analyze call metrics and enhanced the zGuard logging utility to automate mainframe diagnostic reporting.'],
        ['Production support', 'Managed remote server software deployments via Linux CLI/Git and performed live component upgrades on mainframes to prevent assembly line downtime.'],
      ],
    },
    {
      company: 'Astronomic Studios', role: 'Full Stack Software Engineering Intern', start: 'Nov 2021', end: 'May 2022',
      points: [
        ['Full stack', 'Architected a React and Bootstrap client portal backed by a RESTful MVC API and MySQL database.'],
        ['Cloud & DevOps', 'Standardized deployment environments using Docker and hosted application services on AWS EC2.'],
      ],
    },
  ],
  education: {
    school: 'University at Albany',
    degree: 'B.S. Electrical & Computer Engineering',
    detail: 'Concentration in Electronics · Minor in Mathematics',
  },
  // The featured projects shown right under the intro, in this order. `project`
  // must match a project's `name` below; its repo, demo link and tags come from there.
  featured: [{
    project: 'Smart Home Planner',
    headline: 'Plan a smart home room by room, and get a parts list that works together.',
    pitch:
      'Pick your phone ecosystem, choose rooms and what you want each one to do, and the planner works out a compatible shopping list: hubs, lights, plugs, sensors, locks and cameras. It flags anything that needs wiring or a licensed electrician, offers renter-friendly swaps, and shows every device on a floor plan of your home.',
    points: [
      ['Guided wizard', 'Four steps or a one-click starter kit. No account, no email, and your plan saves on your device.'],
      ['Compatibility engine', 'A tested TypeScript engine checks every device against the hub and ecosystem you chose.'],
      ['Floor plan view', 'Drag devices around your rooms and see camera views and hub links at a glance.'],
      ['Setup guide', 'Hub steps, device steps and a checklist for each room, ready to copy or print.'],
    ],
    images: [
      { src: 'img/smart-home-planner-floorplan.jpg', alt: 'Smart Home Planner floor plan view with lights, plugs, sensors and cameras placed in each room' },
      { src: 'img/smart-home-planner-plan.jpg', alt: 'Smart Home Planner plan page with a one-time cost and warnings for devices that need wiring' },
    ],
  }, {
    project: 'OpenPedal',
    headline: 'A wireless foot pedal you build yourself, for push-to-talk, shortcuts and media keys.',
    pitch:
      'A metal footswitch, a small Nordic nRF52840 board and a 3D-printed holder become a Bluetooth keyboard for your foot. The pedal does its own typing, so your bindings live on the pedal, and a Windows tray app sets it up and switches profiles to match the program in front. The firmware, the app and the printed parts are all open source.',
    points: [
      ['Four gestures', 'Tap, long press, double press and triple press can each send a shortcut, a sequence or a media key. Or hold a key down for push-to-talk.'],
      ['Firmware', 'Portable C++ on the nRF52840. It stores up to 32 profiles on the pedal and is built to sleep when idle.'],
      ['Configurator app', 'A Qt 6 / QML tray app that edits profiles over Bluetooth or USB. It is tested against the real firmware code.'],
      ['Printed holder', 'Parametric FreeCAD scripts generate a case that screws into the footswitch and keeps the antenna outside the metal.'],
    ],
    images: [
      { src: 'img/openpedal-configurator.jpg', alt: 'OpenPedal Configurator with a Teams calls profile: tap, long press and double press each send a keyboard shortcut' },
      { src: 'img/openpedal-holder.jpg', alt: 'Exploded 3D render of the OpenPedal holder: end cap, controller board on its battery, and the threaded round body' },
    ],
  }],
  // Each project's status comes live from its GitHub repo (see index.html).
  // `repo` is owner/name. Until that repo exists (or while it's private), the card
  // shows `status` instead. Create a public repo with that name and the card goes live.
  // `demo` (optional) is a link to try the project; the card shows a "try it" link.
  projects: [
    {
      name: 'Smart Home Planner', repo: 'JebadiahParillo/SmartHomePlanner', status: 'In development',
      demo: 'https://jebadiahparillo.github.io/SmartHomePlanner/',
      tags: ['TypeScript', 'React', 'Smart home'],
      blurb: 'Plan each room in a guided wizard and it works out a compatible parts list, flags anything that needs an electrician, and shows every device on a floor plan. Try it in your browser with example prices; the MVP (verified catalog and real prices) is in progress.',
    },
    {
      name: 'Personal website', repo: 'JebadiahParillo/JebadiahParillo.github.io', status: 'Live',
      tags: ['HTML', 'Tailwind', 'GitHub Pages'],
      blurb: 'This site. Plain HTML and vanilla JS, with project statuses pulled live from GitHub.',
    },
    {
      name: 'AI coding workflow', repo: 'JebadiahParillo/ai-workflow', status: 'Active',
      tags: ['Claude Code', 'Agent skills', 'Shape Up'],
      blurb: 'My evolving workflow for building software with Claude Code: reusable skills for planning, test-first builds and reviews, with work sized in scopes, planned by priority and usage, and some scopes built by a local model.',
    },
    {
      name: 'OpenPedal', repo: 'JebadiahParillo/OpenPedal', status: 'In development',
      tags: ['nRF52840', 'BLE HID', 'Qt 6 / QML'],
      blurb: 'DIY wireless foot pedal on a Nordic nRF board that pairs with Windows as a Bluetooth keyboard, with a Configurator app to remap each button. Working on the bench; the v1.0.0 release is drafted, with build docs for others.',
    },
    {
      name: 'Encoder readout', repo: 'JebadiahParillo/EncoderReadout', status: 'In design',
      tags: ['ESP32', 'Ethernet', 'Siemens S7'],
      blurb: 'A small ESP32 box that sits on a hoist PLC\'s network and shows the live encoder count and target on a 16x2 LCD, so the operator can see both at a glance. Spec and parts list are done; ordering parts for the first build is next.',
    },
    {
      name: 'Wedding planner', repo: 'JebadiahParillo/Wedding-planner', status: 'In development',
      demo: 'https://jebadiahparillo.github.io/Wedding-planner/',
      tags: ['Web app', 'Offline-first', 'Mobile'],
      blurb: 'A free seating and guest-list planner that runs on your phone with no account: paste your guests, add tables of any shape, drag to seat, and share the plan as a file or keep two phones in sync, encrypted end to end. The MVP and live sync are built; it\'s being tested on iPhone.',
    },
    {
      name: 'Multi-numpad mapper', repo: 'JebadiahParillo/multi-numpad-mapper', status: 'In development',
      tags: ['USB HID', 'Raw Input', 'Windows'],
      blurb: 'Turns several USB numpads into independent macro pads, each with its own key mappings.',
    },
    {
      name: 'Wireless HTR foot pedal', repo: 'JebadiahParillo/wireless-htr-pedal', status: 'Idea',
      tags: ['Functional safety', 'Wireless', 'Hold-to-run'],
      blurb: 'A safety-rated, wireless hold-to-run foot pedal for machine and stage motion control.',
    },
    {
      name: 'Hoist collision vision', repo: 'JebadiahParillo/hoist-collision-vision', status: 'Idea',
      tags: ['OpenCV', 'Encoders', 'Stage automation'],
      blurb: 'Camera-based object detection for theatrical hoists. Combines vision with encoder data to send a stop signal before a load hits a set piece or a person.',
    },
    {
      name: 'OpenHMI', repo: 'JebadiahParillo/OpenHMI', status: 'Planned',
      tags: ['Qt 6 / QML', 'HMI', 'Modbus TCP'],
      blurb: 'An open-source (MIT) HMI designer that builds native operator apps for any OS and talks to any PLC, with no vendor-locked panel hardware. The MVP pitch, Modbus TCP first, has been rebuilt as \'the HMI a tech can own\' and is waiting for its build cycle.',
    },
    {
      name: 'PLC diff', repo: 'JebadiahParillo/plc-diff', status: 'Planning',
      tags: ['PLC', 'Git', 'Code review'],
      blurb: 'Readable diffs and pull-request review for PLC programs, in the Git host a team already uses, plus recovery of lost projects into Git. It came out of my research into what controls engineers keep asking for; the brief and architecture are done, and setting up the repo for the first build is next.',
    },
    {
      name: 'Wiring schematic CAD', repo: 'JebadiahParillo/wiring-schematic-cad', status: 'Idea',
      tags: ['CAD', 'Electrical design', 'UL 508A'],
      blurb: 'Software in the spirit of AutoCAD Electrical, designed from the ground up for wiring schematics.',
    },
    {
      name: 'CarPlay customizer', repo: 'JebadiahParillo/carplay-customizer', status: 'Idea',
      tags: ['iOS', 'Swift', 'CarPlay'],
      blurb: 'An iOS app for customizing your CarPlay setup.',
    },
    {
      name: 'Home server', repo: 'JebadiahParillo/home-server', status: 'Running',
      tags: ['Linux', 'Self-hosted', 'Home Assistant'],
      blurb: 'An old laptop turned into a self-hosted home server: private photo backup that replaces cloud storage, media streaming, a password manager, and a Home Assistant system built from spare devices, all reached remotely over a private VPN. Running day to day; I\'m adding services as I go.',
    },
    {
      name: 'PC power remote', repo: 'JebadiahParillo/PC-Remote', status: 'Working',
      tags: ['Mobile', 'Wake-on-LAN', 'Networking'],
      blurb: 'Wake, sleep, restart or shut down a home PC from a phone, and move files to it, through a small relay on a home server over a private VPN. Version 1 is installed and in daily use.',
    },
  ],
};
