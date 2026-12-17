/**
 * Anatomical Region & Pain Category Service Mappings
 * Connects 3D anatomical selections to existing healthcare services and routes.
 */

export const ANATOMY_SERVICES = {
  head: {
    regionId: 'head',
    title: 'Cranial, TMJ & Tension Headaches',
    eyebrow: 'Neuro-Cranial Alignment',
    summary:
      'Targeted neuromuscular release and upper-cervical decompression for cervicogenic headaches, migraines, and temporomandibular joint dysfunction.',
    conditions: ['Cervicogenic Headaches', 'TMJ Dysfunction', 'Occipital Neuralgia', 'Jaw Asymmetry'],
    specialties: ['Upper Cervical Chiropractic', 'Craniosacral Therapy', 'Myofascial Release'],
    serviceSlug: 'neck-pain',
    serviceName: 'Neck & Cranial Care',
  },
  neck: {
    regionId: 'neck',
    title: 'Cervical Spine & Neck Care',
    eyebrow: 'C1–C7 Precision Care',
    summary:
      'Restore cervical curvature, relieve nerve root compression, and resolve chronic tech-neck, whiplash, and radiating upper-extremity numbness.',
    conditions: ['Cervical Disc Herniation', 'Tech Neck & Posture', 'Whiplash Trauma', 'Cervical Radiculopathy'],
    specialties: ['Spine Care', 'Cervical Decompression', 'Neuromuscular Rehab'],
    serviceSlug: 'neck-pain',
    serviceName: 'Neck Pain',
  },
  spine: {
    regionId: 'spine',
    title: 'Thoracic & Lumbar Spine Care',
    eyebrow: 'Full-Column Biomechanics',
    summary:
      'Evidence-based spinal manipulation, non-surgical disc decompression, and postural stabilization for lasting structural resilience.',
    conditions: ['Lumbar Disc Bulge', 'Sciatica & Nerve Impingement', 'Scoliosis Management', 'Facet Joint Syndrome'],
    specialties: ['Spine Care', 'Non-Surgical Decompression', 'Orthopedic Chiropractic'],
    serviceSlug: 'spine-care',
    serviceName: 'Spine Care',
  },
  back: {
    regionId: 'back',
    title: 'Paraspinal & Lower Back Rehabilitation',
    eyebrow: 'Deep Tissue & Core Stability',
    summary:
      'Integrated soft-tissue mobilization and core kinetic training to eliminate acute spasms, chronic lower back stiffness, and postural fatigue.',
    conditions: ['Acute Lumbar Strain', 'Thoracic Outlet Tension', 'Myofascial Trigger Points', 'Postural Kyphosis'],
    specialties: ['Pain Management', 'Active Release Technique', 'Core Stabilization'],
    serviceSlug: 'pain-management',
    serviceName: 'Pain Management',
  },
  shoulders: {
    regionId: 'shoulders',
    title: 'Shoulder Joint & Rotator Cuff',
    eyebrow: 'Glenohumeral Mobility',
    summary:
      'Restore scapular rhythm and pain-free overhead mechanics for rotator cuff tendinopathy, impingement, and frozen shoulder.',
    conditions: ['Rotator Cuff Impingement', 'Adhesive Capsulitis', 'Labral Irritation', 'AC Joint Sprain'],
    specialties: ['Shoulder Pain', 'Sports Medicine', 'Joint Mobilization'],
    serviceSlug: 'shoulder-pain',
    serviceName: 'Shoulder Pain',
  },
  arms: {
    regionId: 'arms',
    title: 'Elbow, Wrist & Repetitive Strain',
    eyebrow: 'Upper Extremity Kinetics',
    summary:
      'Precision joint tracking and nerve gliding protocols for lateral epicondylitis, carpal tunnel syndrome, and repetitive occupational strain.',
    conditions: ['Tennis & Golfer Elbow', 'Carpal Tunnel Syndrome', 'Ulnar Nerve Entrapment', 'Wrist Instability'],
    specialties: ['Pain Management', 'Nerve Mobilization', 'Ergonomic Rehab'],
    serviceSlug: 'pain-management',
    serviceName: 'Pain Management',
  },
  hips: {
    regionId: 'hips',
    title: 'Pelvic Alignment & Hip Mechanics',
    eyebrow: 'Sacroiliac & Pelvic Balance',
    summary:
      'Correct pelvic tilt, sacroiliac joint dysfunction, and piriformis entrapment to restore balanced stride and protect the lumbar spine.',
    conditions: ['SI Joint Dysfunction', 'Piriformis Syndrome', 'Hip Flexor Impingement', 'Labral Stress'],
    specialties: ['Spine Care', 'Pelvic Biomechanics', 'Sports Injuries'],
    serviceSlug: 'spine-care',
    serviceName: 'Spine Care',
  },
  knees: {
    regionId: 'knees',
    title: 'Knee Joint & Patellofemoral Care',
    eyebrow: 'Load & Tracking Optimization',
    summary:
      'Non-invasive patellar tracking correction, soft-tissue decompression, and kinetic-chain strengthening for runners and active New Yorkers.',
    conditions: ['Patellofemoral Pain', 'Meniscal Irritation', 'IT Band Syndrome', 'Patellar Tendinitis'],
    specialties: ['Knee Pain', 'Sports Injuries', 'Gait & Biomechanics'],
    serviceSlug: 'knee-pain',
    serviceName: 'Knee Pain',
  },
  legs: {
    regionId: 'legs',
    title: 'Lower Extremity & Sports Recovery',
    eyebrow: 'Kinetic Chain Performance',
    summary:
      'Accelerated recovery for hamstring strains, quadriceps imbalances, Achilles tendinopathy, and ankle instability.',
    conditions: ['Hamstring & Quad Strains', 'Achilles Tendinopathy', 'Plantar Fasciitis', 'Ankle Sprains'],
    specialties: ['Sports Injuries', 'Shockwave & Soft Tissue', 'Return-to-Sport Rehab'],
    serviceSlug: 'sports-injuries',
    serviceName: 'Sports Injuries',
  },
};

export const PAIN_CATEGORIES = [
  {
    id: 'pain-management',
    label: 'Pain Management',
    regionId: 'back',
    serviceSlug: 'pain-management',
    eyebrow: 'Multimodal Relief',
    headline: 'Targeted Pain Management',
    description:
      'Precision diagnostics and non-opioid interventional protocols designed to quiet chronic inflammation and restore daily movement.',
    treatments: ['Trigger Point Therapy', 'Laser & Shockwave', 'Decompression', 'Postural Re-education'],
  },
  {
    id: 'spine-care',
    label: 'Spine Care',
    regionId: 'spine',
    serviceSlug: 'spine-care',
    eyebrow: 'Cervical · Thoracic · Lumbar',
    headline: 'Comprehensive Spine Care',
    description:
      'Segment-by-segment biomechanical evaluation and gentle spinal decompression for disc herniations, sciatica, and structural alignment.',
    treatments: ['Spinal Manipulation', 'Flexion-Distraction', 'Disc Decompression', '3D Posture Mapping'],
  },
  {
    id: 'knee-pain',
    label: 'Knee Pain',
    regionId: 'knees',
    serviceSlug: 'knee-pain',
    eyebrow: 'Joint Preservation',
    headline: 'Knee Pain & Tracking',
    description:
      'Address the root biomechanical causes of knee pain—from hip-to-ankle alignment to patellar tracking and meniscal load.',
    treatments: ['Patellar Mobilization', 'Gait Analysis', 'Eccentric Loading', 'Myofascial Release'],
  },
  {
    id: 'neck-pain',
    label: 'Neck Pain',
    regionId: 'neck',
    serviceSlug: 'neck-pain',
    eyebrow: 'Cervical Precision',
    headline: 'Neck & Upper Cervical Care',
    description:
      'Relieve persistent neck stiffness, tech-neck strain, and cervicogenic headaches with gentle, image-guided cervical care.',
    treatments: ['Cervical Mobilization', 'Deep Neck Flexor Rehab', 'Nerve Gliding', 'Ergonomic Alignment'],
  },
  {
    id: 'shoulder-pain',
    label: 'Shoulder Pain',
    regionId: 'shoulders',
    serviceSlug: 'shoulder-pain',
    eyebrow: 'Overhead Mobility',
    headline: 'Shoulder & Rotator Cuff',
    description:
      'Restore full scapular mechanics and eliminate impingement pain without invasive procedures.',
    treatments: ['Scapular Stabilization', 'Rotator Cuff Rehab', 'Joint Capsule Release', 'Dry Needling'],
  },
  {
    id: 'sports-injuries',
    label: 'Sports Injuries',
    regionId: 'legs',
    serviceSlug: 'sports-injuries',
    eyebrow: 'Athletic Longevity',
    headline: 'Sports Injury Rehabilitation',
    description:
      'Performance-driven musculoskeletal care trusted by NYC marathoners, dancers, and strength athletes.',
    treatments: ['Active Release (ART)', 'Return-to-Run Protocols', 'Kinetic Screening', 'Soft-Tissue Recovery'],
  },
];
