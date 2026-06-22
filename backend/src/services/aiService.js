import { dbAll } from '../config/db.js';

// Dictionary of keywords for categories
const CATEGORIES = {
  ROADS: ['road', 'pothole', 'highway', 'footpath', 'street', 'bridge', 'asphalt', 'pavement', 'resurfacing', 'street light', 'divider'],
  WATER: ['water', 'leakage', 'sewage', 'djb', 'jal board', 'contamination', 'dirty water', 'pipeline', 'drain', 'supply', 'chlorine', 'pressure'],
  ELECTRICITY: ['electricity', 'power', 'transformer', 'load shedding', 'sparking', 'meter', 'bses', 'ndpl', 'current', 'voltage', 'blackout', 'short circuit', 'wire'],
  SANITATION: ['garbage', 'trash', 'waste', 'dustbin', 'sanitation', 'cleanup', 'sweeping', 'litter', 'debris', 'filth', 'dump', 'mcd'],
  TRANSPORT: ['bus', 'dtc', 'metro', 'station', 'transport', 'traffic', 'fare', 'e-rickshaw', 'auto', 'depot', 'route', 'conductor'],
  HEALTH: ['health', 'hospital', 'clinic', 'mohalla', 'medicine', 'doctor', 'nurse', 'hygiene', 'disease', 'treatment', 'opd', 'patient', 'dispensary'],
  POLICE: ['police', 'safety', 'patrol', 'crime', 'harassment', 'patrolling', 'security', 'theft', 'nuisance', 'drunkenness', 'robbery', 'cctv'],
  EDUCATION: ['school', 'education', 'teacher', 'student', 'class', 'mid-day', 'infrastructure', 'books', 'syllabus', 'classroom', 'principal']
};

const NEGATIVE_WORDS = ['broken', 'leak', 'dirty', 'bad', 'poor', 'worst', 'danger', 'spark', 'fire', 'injury', 'accident', 'corruption', 'delay', 'awful', 'terrible', 'neglect', 'pain', 'suffer', 'illegal', 'unsafe'];
const POSITIVE_WORDS = ['clean', 'good', 'improved', 'happy', 'great', 'resolved', 'thanks', 'helped', 'excellent', 'fast', 'polite', 'safe'];

/**
 * Tokenizes text and removes small/common words
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 2);
}

/**
 * Predict Category based on keyword matching density
 */
export function predictCategory(title, description) {
  const tokens = tokenize(`${title} ${description}`);
  if (tokens.length === 0) return 'WATER'; // default fallback

  let bestCategory = 'WATER';
  let maxScore = -1;

  for (const [category, keywords] of Object.entries(CATEGORIES)) {
    let score = 0;
    tokens.forEach(token => {
      if (keywords.includes(token)) score++;
      // Partial matching
      keywords.forEach(kw => {
        if (token.includes(kw) || kw.includes(token)) {
          score += 0.5;
        }
      });
    });

    if (score > maxScore) {
      maxScore = score;
      bestCategory = category;
    }
  }

  return bestCategory;
}

/**
 * Predict Priority level
 */
export function predictPriority(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  
  // Critical triggers
  const criticalTerms = ['sparking', 'fire', 'short circuit', 'current in water', 'life threatening', 'falling over', 'critical care', 'accident happened', 'collapsing'];
  const highTerms = ['flooded', 'no water for 3 days', 'complete blackout', 'accidents', 'elderly', 'stolen', 'harassed', 'injury', 'contamination', 'hospital emergency'];
  
  if (criticalTerms.some(term => text.includes(term))) {
    return 'critical';
  }
  if (highTerms.some(term => text.includes(term))) {
    return 'high';
  }
  if (text.includes('urgent') || text.includes('immediate') || text.includes('broken') || text.includes('leakage')) {
    return 'medium';
  }
  return 'low';
}

/**
 * Analyze Sentiment of description (-1.0 to 1.0)
 */
export function analyzeSentiment(description) {
  const tokens = tokenize(description);
  if (tokens.length === 0) return 0;

  let negativeCount = 0;
  let positiveCount = 0;

  tokens.forEach(token => {
    if (NEGATIVE_WORDS.includes(token)) negativeCount++;
    if (POSITIVE_WORDS.includes(token)) positiveCount++;
  });

  const total = negativeCount + positiveCount;
  if (total === 0) return -0.2; // default slightly negative since it is a complaint

  return (positiveCount - negativeCount) / total;
}

/**
 * Summarize long text into a single neat sentence
 */
export function summarizeComplaint(title, description) {
  // Simple NLP summarization: Extract first sentence or create a structured sentence
  const sentences = description.split(/[.!?]+/);
  let coreSentence = sentences[0].trim();
  
  if (coreSentence.length > 120) {
    coreSentence = coreSentence.substring(0, 117) + '...';
  }
  return `${title}: ${coreSentence}`;
}

/**
 * Calculate Jaccard similarity between two arrays of tokens
 */
function jaccardSimilarity(tokens1, tokens2) {
  const set1 = new Set(tokens1);
  const set2 = new Set(tokens2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

/**
 * Detect if complaint is a duplicate of an existing unresolved grievance
 */
export async function detectDuplicate(title, description, departmentId, district) {
  const newTokens = tokenize(`${title} ${description}`);
  
  // Fetch open complaints in same department and district
  const existingComplaints = await dbAll(
    "SELECT id, title, description FROM complaints WHERE department_id = ? AND district = ? AND status IN ('submitted', 'assigned', 'in_progress')",
    [departmentId, district]
  );

  for (const comp of existingComplaints) {
    const existingTokens = tokenize(`${comp.title} ${comp.description}`);
    const similarity = jaccardSimilarity(newTokens, existingTokens);
    
    if (similarity > 0.45) { // 45% matching tokens threshold for duplicate detection
      return {
        isDuplicate: true,
        duplicateOfId: comp.id,
        similarity: Math.round(similarity * 100)
      };
    }
  }

  return { isDuplicate: false, duplicateOfId: null, similarity: 0 };
}
