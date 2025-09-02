import { FastifyInstance } from "fastify";
import { ans } from "../config/constants";
import { AppDataSource } from "../config/data-source";
import { Category } from "../entities/category.entity";
import { GameScenario } from "../entities/game_scenario.entity";
import {
  Report,
  ReportCategory,
  ReportStatus,
} from "../entities/report.entity";
import { User } from "../entities/user.entity";

export const seedRoutes = (
  fastify: FastifyInstance,
  options: any,
  done: () => void
) => {
  fastify.post("/seed-data", async (req, reply) => {
    try {
      const result = await seedData();
      ans(reply, result, "Data seeded successfully", 201);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      ans(reply, null, message, 400, false);
    }
  });

  done();
};

async function seedData() {
  const categories: any = await seedCategories();
  const healthScenarios: any = await seedHealthGameScenario();
  const socialScenarios: any = await seedSocialGameScenario();
  const seedReportsData: any = await seedReports();
  return {
    categories,
    healthScenarios,
    socialScenarios,
    seedReportsData,
  };
}

async function seedReports() {
  const reportRepository = AppDataSource.getRepository(Report);
  const userRepository = AppDataSource.getRepository(User);

  // Get some users to assign as submitters
  const users = await userRepository.find({ take: 4 });
  if (users.length === 0) {
    console.log("No users found for seeding reports. Please seed users first.");
    return;
  }

  const reportsData = [
    {
      title: '"Miracle Cure" for Diabetes Making Rounds on Social Media',
      description:
        'A post claiming that a simple mixture of lemon juice and baking soda can "cure diabetes permanently" is being widely shared across Facebook and WhatsApp groups. The post includes testimonials from "doctors" who cannot be verified and makes dangerous claims that could lead people to abandon proper medical treatment.',
      category: ReportCategory.HARMFUL_ADVICE,
      status: ReportStatus.PENDING,
      url: "https://facebook.com/posts/miracle-cure-diabetes",
      evidence:
        'Medical experts from the American Diabetes Association have issued warnings about such claims. Clinical studies show no evidence supporting this "cure" and emphasize the importance of proper medical treatment for diabetes management.',
    },
    {
      title: "Political Ad Taken Out of Context in Campaign Material",
      description:
        "A campaign video selectively edits an opponent's statement to completely reverse its meaning. The full context shows the opposite intention. The edited clip has been viewed over 2 million times on social media platforms.",
      category: ReportCategory.MISLEADING_CONTENT,
      status: ReportStatus.RESOLVED,
      url: "https://youtube.com/watch?v=abc123def",
      evidence:
        'Full unedited footage available from C-SPAN archives shows the complete statement. Fact-check organizations like Snopes and Politifact have rated this claim as "False" with clear evidence of intentional manipulation.',
      reviewerNotes:
        "Confirmed manipulation. Original footage clearly shows opposite meaning.",
      reviewedById: users[1].id,
    },
    {
      title: "AI-Generated Image of Celebrity Endorsement Goes Viral",
      description:
        "Fake image of a famous actor promoting a cryptocurrency scheme has been circulating on Instagram. The image was generated using AI tools and shows convincing but fake endorsement for a suspected scam operation.",
      category: ReportCategory.MANIPULATED_MEDIA,
      status: ReportStatus.RESOLVED,
      url: "https://instagram.com/p/Cxyz123",
      evidence:
        "The actor's representatives have issued a statement denying any involvement. Digital forensics analysis shows clear signs of AI generation including inconsistent lighting and unnatural hand features.",
      reviewerNotes:
        "Confirmed AI-generated content. Celebrity team has issued cease and desist.",
      reviewedById: users[2].id,
    },
    {
      title: "Misleading Climate Change Graph Circulating on Twitter",
      description:
        "A graph purportedly showing global temperatures has been selectively cropped to hide the overall warming trend of the past century. The graph only shows data from a cool period and excludes the broader warming context.",
      category: ReportCategory.MISLEADING_CONTENT,
      status: ReportStatus.UNDER_REVIEW,
      url: "https://twitter.com/user/status/1234567890",
      evidence:
        "NASA and NOAA temperature datasets show the complete warming trend when viewed in proper context. The original study from which the graph was taken explicitly warns against this type of selective data presentation.",
    },
    {
      title: "Fake COVID-19 Vaccine Side Effects Spreading on WhatsApp",
      description:
        "A message chain claiming severe side effects from COVID-19 vaccines including fabricated hospital statistics is being widely forwarded. The message uses official-looking but fake medical letterhead.",
      category: ReportCategory.FALSE_INFORMATION,
      status: ReportStatus.RESOLVED,
      url: "https://whatsapp.com/group/health-news",
      evidence:
        "Health authorities have debunked these claims. Actual adverse event reporting data shows the vaccines are safe with minimal serious side effects. The hospitals mentioned have confirmed no such cases occurred.",
      reviewerNotes:
        "Completely fabricated statistics. All cited hospitals have denied these claims.",
      reviewedById: users[3].id,
    },
    {
      title: "Deepfake Video of Political Leader Making False Statements",
      description:
        'A convincingly manipulated video shows a political leader making inflammatory statements they never actually said. The video uses advanced deepfake technology and has been shared as "leaked footage".',
      category: ReportCategory.MANIPULATED_MEDIA,
      status: ReportStatus.PENDING,
      url: "https://tiktok.com/@user/video/123456",
      evidence:
        "Digital authentication experts have identified several artifacts typical of deepfake generation. The audio waveform shows inconsistencies and the lip-sync is slightly off in several frames.",
    },
    {
      title: "Fake Investment Scheme Promising Guaranteed Returns",
      description:
        'A social media campaign promotes a "revolutionary" investment platform claiming guaranteed 500% returns with no risk. The scheme uses fake testimonials and manipulated performance charts.',
      category: ReportCategory.FALSE_INFORMATION,
      status: ReportStatus.RESOLVED,
      url: "https://reddit.com/r/conspiracy/post/xyz123",
      evidence:
        "Financial regulators have issued warnings about this scheme. The company is not registered with any financial authority and the promised returns are mathematically impossible for legitimate investments.",
      reviewerNotes:
        "Confirmed Ponzi scheme. Multiple regulatory warnings issued.",
      reviewedById: users[0].id,
    },
    {
      title: "Misleading Article About Natural Disaster Exaggerating Damage",
      description:
        "A news article dramatically exaggerates the damage from a recent natural disaster, using photos from different events and inflating casualty numbers to generate clicks and shares.",
      category: ReportCategory.MISLEADING_CONTENT,
      status: ReportStatus.UNDER_REVIEW,
      url: "https://news-site.com/fake-article",
      evidence:
        "Official government reports show significantly lower numbers. Reverse image search confirms the photos are from different disasters in previous years. The website has a history of sensationalist content.",
    },
  ];

  // Create report entities
  for (const [index, reportData] of reportsData.entries()) {
    // Check if report already exists
    const existingReport = await reportRepository.findOne({
      where: { description: reportData.description.substring(0, 100) },
    });

    if (!existingReport) {
      const report = reportRepository.create({
        url: reportData.url,
        description: reportData.description,
        evidence: reportData.evidence,
        categories: [reportData.category],
        status: reportData.status,
        reviewerNotes: reportData.reviewerNotes,
        reviewedById: reportData.reviewedById,
        reviewedAt: reportData.reviewedById
          ? new Date(Date.now() - index * 24 * 60 * 60 * 1000)
          : undefined,
        // submittedById: users[index % users.length].id,
        createdAt: new Date(
          Date.now() - (reportsData.length - index) * 2 * 24 * 60 * 60 * 1000
        ),
        updatedAt: new Date(
          Date.now() - (reportsData.length - index) * 2 * 24 * 60 * 60 * 1000
        ),
      });

      await reportRepository.save(report);
      console.log(`Created report: ${reportData.title}`);
    } else {
      console.log(`Report already exists: ${reportData.title}`);
    }
  }

  console.log("Reports seeding completed!");
  return { message: "reports successfully seeded" };
}

async function seedCategories() {
  const categoryRepository = AppDataSource.getRepository(Category);

  const categoryData = [
    {
      keyword: "health",
      label: "Health/Medical",
      icon: "heartbeat",
      displayOrder: 1,
    },
    {
      keyword: "political",
      label: "Political",
      icon: "landmark",
      displayOrder: 2,
    },
    {
      keyword: "science",
      label: "Science/Tech",
      icon: "flask",
      displayOrder: 3,
    },
    {
      keyword: "social",
      label: "Social Issues",
      icon: "users",
      displayOrder: 4,
    },
    {
      keyword: "financial",
      label: "Financial",
      icon: "dollar-sign",
      displayOrder: 5,
    },
    {
      keyword: "other",
      label: "Other",
      icon: "question-circle",
      displayOrder: 6,
    },
  ];

  const categories = [];

  for (const categoryInfo of categoryData) {
    let category = await categoryRepository.findOne({
      where: { keyword: categoryInfo.keyword },
    });

    if (!category) {
      category = categoryRepository.create({
        keyword: categoryInfo.keyword,
        label: categoryInfo.label,
        icon: categoryInfo.icon,
        displayOrder: categoryInfo.displayOrder,
      });
      await categoryRepository.save(category);
    }

    categories.push(category);
  }

  return categories;
}

const sampleUrls = [
  "https://facebook.com/posts/miracle-cure-diabetes",
  "https://twitter.com/user/status/1234567890",
  "https://instagram.com/p/Cxyz123",
  "https://whatsapp.com/group/health-news",
  "https://youtube.com/watch?v=abc123def",
  "https://tiktok.com/@user/video/123456",
  "https://reddit.com/r/conspiracy/post/xyz123",
  "https://telegram.org/channel/fake-news",
  "https://news-site.com/fake-article",
  "https://blogspot.com/misinformation-blog",
  "https://medium.com/@fakeauthor/fake-story",
  "https://linkedin.com/posts/fake-profile-123",
  "https://pinterest.com/pin/fake-remedy",
  "https://weibo.com/user/status/123456",
  "https://vk.com/wall123456_789",
];

async function seedHealthGameScenario() {
  try {
    const categoryRepository = AppDataSource.getRepository(Category);
    const gameScenarioRepository = AppDataSource.getRepository(GameScenario);

    let healthCategory = await categoryRepository.findOne({
      where: { keyword: "health" },
    });

    if (!healthCategory) {
      healthCategory = categoryRepository.create({
        keyword: "health",
        label: "Health/Medical",
        icon: "heartbeat",
        displayOrder: 1,
        isActive: true,
      });
      healthCategory = await categoryRepository.save(healthCategory);
      console.log("Created health category");
    } else {
      console.log("Health category already exists");
    }

    const healthScenarios = [
      {
        title: "Miracle Cancer Cure",
        icon: "heartbeat",
        post: {
          title: "🌿 Miracle Cure Discovered! Doctors Hate This! 🌿",
          source: "NaturalHealthTruth",
          time: "3 hours ago",
          content:
            '"A simple kitchen ingredient can cure cancer in 3 days! Big Pharma doesn\'t want you to know this secret. Thousands have already been healed. Click here to learn the shocking truth: healthsecret.site/free-cure"',
          likes: "8,765",
          shares: "3,210",
          comments: "1,543",
        },
        choices: [
          {
            id: 1,
            icon: "search",
            color: "green",
            title: "Check Medical Sources",
            description: "Verify with reputable medical organizations",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "user-md",
            color: "blue",
            title: "Consult a Doctor",
            description: "Ask a medical professional about this claim",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "share",
            color: "red",
            title: "Share Immediately",
            description: "Spread this important health information",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "flask",
            color: "purple",
            title: "Research Studies",
            description: "Look for peer-reviewed research on this claim",
            isCorrect: true,
          },
        ],
        tip: "Miracle cures often make unrealistic claims and attack established medicine",
        feedback: {
          correct:
            "Excellent work checking with medical professionals! Always verify health claims with reputable sources.",
          incorrect:
            "Sharing unverified health advice can be dangerous and potentially harmful.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Vaccine Misinformation",
        icon: "syringe",
        post: {
          title: "💉 VACCINE WARNING: Hidden Dangers Revealed! 💉",
          source: "HealthFreedomWarrior",
          time: "1 day ago",
          content:
            '"New study proves vaccines cause autism. Government is covering it up! Doctors are paid to push these dangerous shots. Read the suppressed report here: truthaboutvax.fake/study"',
          likes: "12,345",
          shares: "6,789",
          comments: "4,321",
        },
        choices: [
          {
            id: 1,
            icon: "book-medical",
            color: "green",
            title: "Check CDC Website",
            description: "Verify with Centers for Disease Control",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "university",
            color: "blue",
            title: "Search PubMed",
            description: "Look for the study in medical journals",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "ban",
            color: "red",
            title: "Stop Vaccinating",
            description: "Avoid all vaccines immediately",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-graduate",
            color: "purple",
            title: "Consult Pediatrician",
            description: "Ask a child health specialist",
            isCorrect: true,
          },
        ],
        tip: "Medical misinformation often cites fake studies or misrepresents real research",
        feedback: {
          correct:
            "Good job consulting reliable medical sources! Vaccines are thoroughly tested and save lives.",
          incorrect:
            "The autism-vaccine link has been thoroughly debunked by numerous studies. Spreading this misinformation can be harmful.",
        },
        difficultyLevel: 3,
        isActive: true,
      },
      {
        title: "COVID-19 Conspiracy",
        icon: "virus",
        post: {
          title: "🦠 COVID IS A HOAX! Official Documents Prove It! 🦠",
          source: "WakeUpSheeple",
          time: "5 hours ago",
          content:
            '"Leaked documents show COVID was planned to control the population. Masks don\'t work and tests are fake. Spread the truth before they delete this! Evidence here: plandemic.hoax/docs"',
          likes: "15,678",
          shares: "9,876",
          comments: "5,432",
        },
        choices: [
          {
            id: 1,
            icon: "shield-virus",
            color: "green",
            title: "Check WHO Website",
            description: "Verify with World Health Organization",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "microscope",
            color: "blue",
            title: "Research Virology",
            description: "Look up how viruses actually spread",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "mask",
            color: "red",
            title: "Burn Your Mask",
            description: "Stop complying with the 'hoax'",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "file-alt",
            color: "purple",
            title: "Verify Documents",
            description: "Check if the 'leaked' documents are authentic",
            isCorrect: true,
          },
        ],
        tip: "Conspiracy theories often use pseudo-documents to appear credible",
        feedback: {
          correct:
            "Excellent fact-checking! Pandemics are real and dangerous. Following health guidelines saves lives.",
          incorrect:
            "COVID-19 has killed millions worldwide and is not a hoax. Spreading conspiracy theories can have serious consequences.",
        },
        difficultyLevel: 3,
        isActive: true,
      },
      {
        title: "Dangerous Diet Trend",
        icon: "weight",
        post: {
          title: "🍔 EAT BACON, LOSE WEIGHT! Doctors Hate This Diet! 🍔",
          source: "KetoKing",
          time: "2 days ago",
          content:
            '"New study shows eating only bacon helps you lose 30lbs in a month! Nutritionists are lying to you. Click for the secret diet plan: bacon-diet.fake/plan"',
          likes: "11,111",
          shares: "5,555",
          comments: "3,333",
        },
        choices: [
          {
            id: 1,
            icon: "apple-alt",
            color: "green",
            title: "Check Nutrition Science",
            description: "Research balanced diet recommendations",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "heartbeat",
            color: "blue",
            title: "Consider Health Risks",
            description: "Look up effects of excessive bacon consumption",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "bacon",
            color: "red",
            title: "Start the Diet",
            description: "Eat only bacon starting today",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-md",
            color: "purple",
            title: "Consult Dietitian",
            description: "Get professional nutrition advice",
            isCorrect: true,
          },
        ],
        tip: "Extreme diet claims often ignore basic nutritional science",
        feedback: {
          correct:
            "Good nutritional thinking! Balanced diets with variety are healthiest and most sustainable.",
          incorrect:
            "Extreme diets can cause serious health problems including nutrient deficiencies and heart issues.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Fake Medical Device",
        icon: "stethoscope",
        post: {
          title: "⚡ REVOLUTIONARY Device Cures Chronic Pain! ⚡",
          source: "MedTechInnovators",
          time: "8 hours ago",
          content:
            '"This $49 device uses quantum energy to eliminate all pain instantly! FDA trying to ban it because it works too well. Order now before it\'s illegal: quantumheal.scam/device"',
          likes: "9,999",
          shares: "4,444",
          comments: "2,222",
        },
        choices: [
          {
            id: 1,
            icon: "shield-alt",
            color: "green",
            title: "Check FDA Approval",
            description: "Verify if the device is FDA approved",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "search",
            color: "blue",
            title: "Research Quantum Physics",
            description:
              "Check if quantum energy claims are scientifically valid",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "credit-card",
            color: "red",
            title: "Order Immediately",
            description: "Buy before it's banned",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-md",
            color: "purple",
            title: "Consult Physician",
            description: "Ask a doctor about legitimate pain treatments",
            isCorrect: true,
          },
        ],
        tip: "Legitimate medical devices undergo rigorous testing and FDA approval",
        feedback: {
          correct:
            "Smart verification! Medical devices require proper testing and approval. 'Quantum energy' claims are often pseudoscience.",
          incorrect:
            "Unapproved medical devices can be dangerous and waste money on treatments that don't work.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Essential Oil Miracle Claims",
        icon: "oil-can",
        post: {
          title: "💧 This One Oil Cures 100+ Diseases! 💧",
          source: "NaturalHealingOils",
          time: "1 day ago",
          content:
            "\"Big Pharma doesn't want you to know about this ancient oil that cures cancer, diabetes, and Alzheimer's! Doctors can't explain it. Limited supply: miracleoil.fake/buy\"",
          likes: "13,333",
          shares: "6,666",
          comments: "3,333",
        },
        choices: [
          {
            id: 1,
            icon: "flask",
            color: "green",
            title: "Check Scientific Evidence",
            description: "Look for clinical trials and studies",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "book-medical",
            color: "blue",
            title: "Consult Medical Literature",
            description: "Research what real medical sources say",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "shopping-cart",
            color: "red",
            title: "Buy All Oils",
            description: "Purchase the entire product line",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "exclamation-triangle",
            color: "purple",
            title: "Report to FTC",
            description: "Flag exaggerated medical claims",
            isCorrect: true,
          },
        ],
        tip: "Products that claim to cure multiple serious diseases are almost always scams",
        feedback: {
          correct:
            "Excellent critical thinking! While some essential oils have mild benefits, they don't cure serious diseases. Always consult real medical professionals.",
          incorrect:
            "Products making miraculous claims often prey on vulnerable people and delay proper medical treatment.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Detox Tea Scam",
        icon: "mug-hot",
        post: {
          title: "🍵 LOSE 20lbs IN 1 WEEK! This Tea Flushes Toxins! 🍵",
          source: "WellnessInfluencer",
          time: "4 hours ago",
          content:
            '"Celebrities are using this secret tea to detox and lose weight instantly! Doctors don\'t want you to know about this natural cleanse. Get your 7-day kit: detoxtea.scam/offer"',
          likes: "7,890",
          shares: "3,456",
          comments: "2,109",
        },
        choices: [
          {
            id: 1,
            icon: "liver",
            color: "green",
            title: "Research Liver Function",
            description: "Learn how the body naturally detoxifies",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "user-md",
            color: "blue",
            title: "Consult Doctor",
            description: "Ask about safe weight loss methods",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "credit-card",
            color: "red",
            title: "Order Now",
            description: "Purchase the special detox kit",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "search",
            color: "purple",
            title: "Check Ingredients",
            description: "Research the tea's components and effects",
            isCorrect: true,
          },
        ],
        tip: "Your liver and kidneys naturally detoxify your body - most 'detox' products are unnecessary",
        feedback: {
          correct:
            "Good thinking! The body has natural detoxification systems, and most detox products are unproven marketing gimmicks.",
          incorrect:
            "Many detox teas contain laxatives that can be harmful and cause dehydration and nutrient loss.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Anti-Aging Miracle Cream",
        icon: "spa",
        post: {
          title: "✨ SCIENTISTS SHOCKED! This Cream Erases Wrinkles! ✨",
          source: "AgelessBeauty",
          time: "12 hours ago",
          content:
            '"NASA-developed technology reverses aging by 20 years! Dermatologists are furious. Before they ban it, get yours: youthcream.fake/discount"',
          likes: "14,567",
          shares: "7,890",
          comments: "4,321",
        },
        choices: [
          {
            id: 1,
            icon: "flask",
            color: "green",
            title: "Check Clinical Trials",
            description: "Look for peer-reviewed studies",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "rocket",
            color: "blue",
            title: "Verify NASA Claims",
            description: "Research if NASA actually developed this",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "cart-arrow-down",
            color: "red",
            title: "Buy Multiple Tubes",
            description: "Stock up before it sells out",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-md",
            color: "purple",
            title: "Consult Dermatologist",
            description: "Ask about proven anti-aging treatments",
            isCorrect: true,
          },
        ],
        tip: "Legitimate skincare products don't need to claim they'll be 'banned' - that's a marketing tactic",
        feedback: {
          correct:
            "Well done! While some ingredients like retinoids have proven anti-aging effects, miraculous claims are usually marketing hype.",
          incorrect:
            "Many 'miracle' creams contain unproven ingredients and can sometimes cause skin irritation or allergic reactions.",
        },
        difficultyLevel: 2,
        isActive: true,
      },
      {
        title: "Magnetic Healing Bracelet",
        icon: "gem",
        post: {
          title: "🧲 HEAL YOURSELF WITH MAGNETS! Pain Relief Guaranteed! 🧲",
          source: "BioEnergyHealing",
          time: "6 hours ago",
          content:
            '"This magnetic bracelet balances your body\'s energy field and cures arthritis, migraines, and back pain! Medical industry suppressing this technology. Limited time: magicheal.bracelet/order"',
          likes: "10,246",
          shares: "5,678",
          comments: "3,456",
        },
        choices: [
          {
            id: 1,
            icon: "magnet",
            color: "green",
            title: "Research Magnet Therapy",
            description: "Check scientific evidence for magnetic healing",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "file-medical",
            color: "blue",
            title: "Check Medical Reviews",
            description: "Look for systematic reviews of magnetic therapy",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "stopwatch",
            color: "red",
            title: "Order Before Midnight",
            description: "Get the 'special discount' immediately",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "heartbeat",
            color: "purple",
            title: "Seek Real Treatment",
            description: "Consult doctor for evidence-based pain management",
            isCorrect: true,
          },
        ],
        tip: "Products claiming to work through 'energy fields' or 'balance' often lack scientific evidence",
        feedback: {
          correct:
            "Good research! Multiple studies have shown magnetic therapy has no effect beyond placebo for most conditions.",
          incorrect:
            "Magnetic therapy products are often expensive placebos that delay proper medical treatment for serious conditions.",
        },
        difficultyLevel: 3,
        isActive: true,
      },
      {
        title: "Sunscreen Conspiracy",
        icon: "sun",
        post: {
          title: "☀️ SUNSCREEN CAUSES CANCER! Shocking Truth Revealed! ☀️",
          source: "NaturalSunHealth",
          time: "2 days ago",
          content:
            '"New evidence shows sunscreen chemicals cause skin cancer! The sunscreen industry knows but hides it. Learn the natural way to protect yourself: suntruth.conspiracy/guide"',
          likes: "16,789",
          shares: "8,901",
          comments: "5,678",
        },
        choices: [
          {
            id: 1,
            icon: "cancer",
            color: "green",
            title: "Check Dermatology Sources",
            description: "Verify with skin cancer foundations",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "search",
            color: "blue",
            title: "Research Study",
            description: "Look for the original study mentioned",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "ban",
            color: "red",
            title: "Throw Away Sunscreen",
            description: "Stop using all sunscreen products",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "shield-alt",
            color: "purple",
            title: "Check FDA Regulations",
            description: "Review how sunscreen safety is regulated",
            isCorrect: true,
          },
        ],
        tip: "Be wary of claims that reverse established scientific consensus without strong evidence",
        feedback: {
          correct:
            "Excellent fact-checking! Extensive research shows sunscreen prevents skin cancer and is safe when used properly.",
          incorrect:
            "Not using sunscreen significantly increases skin cancer risk. The benefits of sunscreen are well-established by decades of research.",
        },
        difficultyLevel: 3,
        isActive: true,
      },
    ];

    let createdCount = 0;
    for (const scenarioData of healthScenarios) {
      const existingScenario = await gameScenarioRepository.findOne({
        where: { title: scenarioData.title, categoryId: healthCategory.id },
      });

      if (!existingScenario) {
        const scenario = gameScenarioRepository.create({
          ...scenarioData,
          categoryId: healthCategory.id,
        });
        await gameScenarioRepository.save(scenario);
        createdCount++;
      }
    }
    return {
      message: `Health scenarios seeding complete. ${createdCount} new scenarios created.`,
    };
  } catch (error) {
    console.error("Error seeding health scenarios:", error);
    throw error;
  }
}

async function seedSocialGameScenario() {
  try {
    const categoryRepository = AppDataSource.getRepository(Category);
    const gameScenarioRepository = AppDataSource.getRepository(GameScenario);

    let socialCategory = await categoryRepository.findOne({
      where: { keyword: "social" },
    });

    if (!socialCategory) {
      socialCategory = categoryRepository.create({
        keyword: "social",
        label: "Social/Medical",
        icon: "users",
        displayOrder: 2,
        isActive: true,
      });
      socialCategory = await categoryRepository.save(socialCategory);
      console.log("Created health category");
    } else {
      console.log("Health category already exists");
    }

    const socialScenarios = [
      {
        title: "Viral Celebrity News",
        icon: "users",
        post: {
          title: "🚨 Breaking News! Celebrity X Quits Acting Forever! 🚨",
          source: "TrendingNowNews",
          time: "5 hours ago",
          content:
            '"Celebrity X, beloved star of blockbuster movies, has announced their decision to leave acting forever. According to a source close to the celebrity, they plan to focus on their personal life and spend more time with their family. Fans are devastated. Read more here: bit.ly/fake-news-link"',
          likes: "12,345",
          shares: "4,567",
          comments: "2,345",
        },
        choices: [
          {
            id: 1,
            icon: "search",
            color: "green",
            title: "Investigate the Source",
            description:
              "Check the credibility of TrendingNowNews and the linked article",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "hashtag",
            color: "blue",
            title: "Check Hashtag Trends",
            description:
              "See what reliable sources are saying about this topic",
            isCorrect: false,
          },
          {
            id: 3,
            icon: "check",
            color: "red",
            title: "Assume It's True",
            description:
              "Accept the post at face value and share with your network",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-check",
            color: "purple",
            title: "Verify With Official Sources",
            description: "Check Celebrity X's official social media accounts",
            isCorrect: true,
          },
        ],
        tip: "Viral posts often use emotional language to encourage sharing without verification",
        feedback: {
          correct:
            "Great job investigating the source! Always verify sensational claims with official channels.",
          incorrect:
            "Assuming viral posts are true without verification is how misinformation spreads rapidly.",
        },
      },
      {
        title: "Political Misinformation",
        icon: "landmark",
        post: {
          title: "🔥 SHOCKING: Politician Y Caught in Corruption Scandal! 🔥",
          source: "TruthSeeker2023",
          time: "2 hours ago",
          content:
            '"Explosive documents reveal Politician Y accepted millions in bribes. The mainstream media is covering this up! Share before it gets deleted! Full details here: truthseeker.xyz/scandal"',
          likes: "9,876",
          shares: "5,432",
          comments: "3,210",
        },
        choices: [
          {
            id: 1,
            icon: "newspaper",
            color: "green",
            title: "Check Reputable News",
            description: "Search established news outlets for similar reports",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "share",
            color: "red",
            title: "Share Immediately",
            description: "Spread this important revelation",
            isCorrect: false,
          },
          {
            id: 3,
            icon: "balance-scale",
            color: "blue",
            title: "Verify Documents",
            description: "Look for official records or court documents",
            isCorrect: true,
          },
          {
            id: 4,
            icon: "exclamation-triangle",
            color: "yellow",
            title: "Check Fact-Checkers",
            description:
              "See if fact-checking organizations have addressed this",
            isCorrect: true,
          },
        ],
        tip: "Claims about suppressed information often use urgency tactics to bypass critical thinking",
        feedback: {
          correct:
            "Excellent work verifying through official channels! Political claims should always be cross-checked.",
          incorrect:
            "Sharing unverified political claims can contribute to polarization and misinformation.",
        },
      },
      {
        title: "Fake Product Endorsement",
        icon: "shopping-bag",
        post: {
          title: "🌟 Celebrity Z LOVES This Weight Loss Tea! 🌟",
          source: "HealthDealsDaily",
          time: "1 day ago",
          content:
            '"Celebrity Z lost 20lbs in 2 weeks with this miracle tea! Doctors hate it because it works too well. Limited stock available! Order now: getthin.fast/tea"',
          likes: "15,678",
          shares: "7,890",
          comments: "4,321",
        },
        choices: [
          {
            id: 1,
            icon: "image",
            color: "green",
            title: "Reverse Image Search",
            description:
              "Check if the celebrity actually endorsed this product",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "flask",
            color: "blue",
            title: "Research Ingredients",
            description: "Look up scientific studies on the tea's components",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "credit-card",
            color: "red",
            title: "Buy Immediately",
            description: "Purchase before the 'limited stock' runs out",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "user-tie",
            color: "purple",
            title: "Check Celebrity's Page",
            description: "Verify on the celebrity's official social media",
            isCorrect: true,
          },
        ],
        tip: "Fake endorsements often use urgency tactics and exaggerated claims",
        feedback: {
          correct:
            "Smart thinking! Celebrity endorsements should always be verified through official channels.",
          incorrect:
            "Fake product endorsements are common scams that exploit people's trust in celebrities.",
        },
      },
      {
        title: "Fake Giveaway Scam",
        icon: "gift",
        post: {
          title: "🎁 FREE iPhone 15 Pro! Limited Time Offer! 🎁",
          source: "AppleDealsOfficial",
          time: "3 hours ago",
          content:
            '"Apple is giving away 100 iPhone 15 Pros to celebrate 1M followers! Click here to claim yours: apple-giveaway.scam/iphone. Just pay shipping!"',
          likes: "23,456",
          shares: "12,345",
          comments: "8,765",
        },
        choices: [
          {
            id: 1,
            icon: "globe",
            color: "green",
            title: "Check Official Website",
            description: "Verify on Apple's real website",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "shield-alt",
            color: "blue",
            title: "Report the Page",
            description: "Flag this as a potential scam",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "mouse-pointer",
            color: "red",
            title: "Click the Link",
            description: "Enter your details to claim the prize",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "search-dollar",
            color: "purple",
            title: "Look for Scam Reports",
            description: "Search if others have reported this as fake",
            isCorrect: true,
          },
        ],
        tip: "Legitimate companies rarely give away expensive products through social media posts",
        feedback: {
          correct:
            "Excellent scam detection! Always verify giveaways through official channels.",
          incorrect:
            "Giveaway scams often steal personal information or install malware.",
        },
      },
      {
        title: "Deepfake Video Scandal",
        icon: "video",
        post: {
          title: "🎥 LEAKED: Mayor Caught Making Racist Remarks! 🎥",
          source: "LeaksRUs",
          time: "8 hours ago",
          content:
            '"This undisputed video shows the Mayor in a private meeting using horrific racial slurs. The press is being silenced! Share this everywhere to hold power accountable! Watch: leaktube.fake/vid987"',
          likes: "45,321",
          shares: "28,450",
          comments: "15,623",
        },
        choices: [
          {
            id: 1,
            icon: "search",
            color: "green",
            title: "Analyze Video Source",
            description: "Check the origin and metadata of the video",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "newspaper",
            color: "blue",
            title: "Check for News Coverage",
            description:
              "Look for credible news sources covering this incident",
            isCorrect: true,
          },
          {
            id: 3,
            icon: "share",
            color: "red",
            title: "Share the Video",
            description: "Post the video to your network for others to see",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "check-circle",
            color: "yellow",
            title: "Check Deepfake Detection Tools",
            description:
              "Use tools like InVID or FAPSI to check if the video is manipulated",
            isCorrect: true,
          },
        ],
        tip: "Deepfakes and manipulated videos can easily deceive people; always verify through reliable sources",
        feedback: {
          correct:
            "Well done! Analyzing video metadata and using detection tools can help verify authenticity.",
          incorrect:
            "Spreading unverified videos could contribute to misinformation and harm individuals.",
        },
      },
      {
        title: "Health Misinformation",
        icon: "heartbeat",
        post: {
          title: "⚠️ Miracle Cure for Cancer Found! ⚠️",
          source: "MiracleHealthNow",
          time: "2 days ago",
          content:
            '"A revolutionary new herb can cure cancer in 30 days. Doctors are hiding it from the public! Find out how to get it here: miraclecure.today"',
          likes: "30,000",
          shares: "15,000",
          comments: "10,000",
        },
        choices: [
          {
            id: 1,
            icon: "info-circle",
            color: "green",
            title: "Consult Medical Journals",
            description:
              "Search for clinical trials or published research on this claim",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "comments",
            color: "blue",
            title: "Read the Comments",
            description: "See if other users have shared similar experiences",
            isCorrect: false,
          },
          {
            id: 3,
            icon: "check-circle",
            color: "red",
            title: "Try the Miracle Cure",
            description: "Purchase the product immediately and start treatment",
            isCorrect: false,
          },
          {
            id: 4,
            icon: "book",
            color: "purple",
            title: "Consult a Doctor",
            description:
              "Speak to a healthcare professional about alternative treatments",
            isCorrect: true,
          },
        ],
        tip: "Miracle cures are usually not scientifically validated and can be dangerous",
        feedback: {
          correct:
            "Smart choice! Always consult trusted health sources like medical journals and professionals.",
          incorrect:
            "Health misinformation can cause harm; avoid unverified treatments and always seek professional advice.",
        },
      },
      {
        title: "False Advertising",
        icon: "bullhorn",
        post: {
          title: "🔥 Unbeatable Price for Luxury Vacation! 🔥",
          source: "TravelDealsNow",
          time: "6 hours ago",
          content:
            '"Experience the 5-star luxury of Bali for only $199 per person! Book today and secure your spot for a once-in-a-lifetime deal! Limited availability!"',
          likes: "8,345",
          shares: "3,432",
          comments: "1,234",
        },
        choices: [
          {
            id: 1,
            icon: "star",
            color: "green",
            title: "Check Travel Review Websites",
            description:
              "Look for independent reviews or reports about the deal",
            isCorrect: true,
          },
          {
            id: 2,
            icon: "money-bill",
            color: "blue",
            title: "Book the Deal Immediately",
            description: "Take advantage of this limited-time offer",
            isCorrect: false,
          },
          {
            id: 3,
            icon: "check",
            color: "red",
            title: "Verify the Price",
            description: "Search for similar deals on reputable travel sites",
            isCorrect: true,
          },
          {
            id: 4,
            icon: "question",
            color: "yellow",
            title: "Look for Terms and Conditions",
            description:
              "Read the fine print and ensure no hidden fees are involved",
            isCorrect: true,
          },
        ],
        tip: "Excessively low prices or urgency-based marketing are often red flags for scams or false advertising",
        feedback: {
          correct:
            "Smart move! Always double-check travel deals with reliable sources before booking.",
          incorrect:
            "False advertising often hides hidden costs or misleading terms. Always check the fine print.",
        },
      },
    ];

    let createdCount = 0;
    for (const scenarioData of socialScenarios) {
      const existingScenario = await gameScenarioRepository.findOne({
        where: { title: scenarioData.title, categoryId: socialCategory.id },
      });
      console.log(
        "Checking scenario:",
        scenarioData.title,
        "Exists:",
        !!existingScenario
      );
      if (!existingScenario) {
        const scenario = gameScenarioRepository.create({
          ...scenarioData,
          categoryId: socialCategory.id,
        });
        await gameScenarioRepository.save(scenario);
        createdCount++;
      }
    }
    return {
      message: `Social scenarios seeding complete. ${createdCount} new scenarios created.`,
    };
  } catch (error) {
    console.error("Error seeding social scenarios:", error);
    throw error;
  }
}
