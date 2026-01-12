import re
from collections import Counter
from typing import Dict, List, Tuple

STOPWORDS = set("""
a an the and or for of in on to from with by as is are was were be been being that this these those it its into about across over under through between before after than then if else when while where who whom whose which what why how do does did done can could should would may might must not no yes you your we our they their he she his her them i me my de da do das dos e o a os as para por com em um uma uns umas que se na no nas nos ao aos à às como mais menos muito muito pouco sobre entre antes depois não sim seu sua seus suas ele ela eles elas eu nós voce você voces vocês""".split())

AREA_KEYWORDS = {
    "AI": ["artificial intelligence", "machine learning", "llm", "agent", "neural", "algorithm", "model", "data", "automation", "inteligência artificial", "ia"],
    "Smart Cities": ["smart city", "smart cities", "urban", "cidade", "cidades", "mobilidade", "governance", "surveillance", "public space"],
    "Finance": ["finance", "financial", "bank", "credit", "investment", "risk", "macrofinancial", "capital", "finanças", "mercado"],
    "Healthcare": ["health", "healthcare", "medical", "patient", "clinical", "hospital", "saúde", "medicina"],
    "Business": ["business", "startup", "venture", "revenue", "customer", "product", "market", "negócio", "empresa"],
    "Research": ["research", "study", "paper", "methodology", "literature", "evidence", "academic", "pesquisa", "artigo"],
    "Legal": ["law", "legal", "regulation", "compliance", "contract", "governance", "privacy", "lei", "jurídico", "regulação"],
}

SUBJECT_KEYWORDS = {
    "AI Governance": ["governance", "ethics", "responsible ai", "transparency", "explainability", "accountability", "regulation"],
    "Knowledge Management": ["knowledge", "document", "second brain", "notes", "classification", "retrieval"],
    "Smart Cities and Urban Intelligence": ["smart city", "smart cities", "urban", "mobility", "city", "public space"],
    "Financial AI and Risk": ["financial", "risk", "bank", "credit", "macrofinancial", "cybersecurity"],
    "Healthcare AI": ["healthcare", "medical", "patient", "clinical", "health"],
    "Business Strategy": ["business", "startup", "strategy", "market", "customer", "revenue"],
    "Academic Research": ["research", "study", "methodology", "literature", "paper", "article"],
}


def detect_language(text: str) -> str:
    sample = (text or "")[:5000].lower()
    portuguese_markers = ["ção", "ões", "não", "para", "com", "uma", "das", "dos", "inteligência", "cidade"]
    english_markers = ["the", "and", "research", "data", "smart", "city", "artificial", "intelligence"]
    pt_score = sum(sample.count(marker) for marker in portuguese_markers)
    en_score = sum(sample.count(marker) for marker in english_markers)
    if pt_score > en_score:
        return "pt"
    return "en"


def classify_area_subject(text: str) -> Tuple[str, str]:
    sample = (text or "")[:20000].lower()

    area_scores = {}
    for area, keywords in AREA_KEYWORDS.items():
        area_scores[area] = sum(sample.count(keyword.lower()) for keyword in keywords)

    subject_scores = {}
    for subject, keywords in SUBJECT_KEYWORDS.items():
        subject_scores[subject] = sum(sample.count(keyword.lower()) for keyword in keywords)

    area = max(area_scores, key=area_scores.get) if area_scores else "Research"
    subject = max(subject_scores, key=subject_scores.get) if subject_scores else "Academic Research"

    if area_scores.get(area, 0) == 0:
        area = "Research"
    if subject_scores.get(subject, 0) == 0:
        subject = "Academic Research"

    return area, subject


def extract_keywords(text: str, limit: int = 12) -> List[str]:
    words = re.findall(r"\b[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\-]{3,}\b", (text or "").lower())
    filtered = [word for word in words if word not in STOPWORDS and len(word) > 3]
    counts = Counter(filtered)
    return [word for word, _ in counts.most_common(limit)]


def extract_entities(text: str, limit: int = 25) -> List[Dict]:
    candidates = re.findall(r"\b(?:[A-ZÀ-Ý][a-zà-ÿ]+(?:\s+|$)){1,4}", text or "")
    cleaned = []
    for candidate in candidates:
        label = candidate.strip()
        if len(label) < 3:
            continue
        if label.lower() in STOPWORDS:
            continue
        if label.lower().startswith(("figure", "table", "source", "chapter")):
            continue
        cleaned.append(label)

    counts = Counter(cleaned)
    entities = []
    for label, occurrences in counts.most_common(limit):
        entity_type = "concept"
        if any(token in label.lower() for token in ["university", "institute", "commission", "bank", "fund", "company", "city"]):
            entity_type = "organization"
        entities.append({
            "label": label,
            "entity_type": entity_type,
            "occurrences": int(occurrences),
            "confidence": min(0.95, 0.45 + occurrences * 0.05),
        })
    return entities


def summarize_text(text: str, max_chars: int = 800) -> str:
    clean = re.sub(r"\s+", " ", text or "").strip()
    if not clean:
        return "No extractable text was found."

    sentences = re.split(r"(?<=[.!?])\s+", clean)
    selected = []
    total = 0
    for sentence in sentences:
        if len(sentence) < 40:
            continue
        if total + len(sentence) > max_chars:
            break
        selected.append(sentence)
        total += len(sentence)
        if len(selected) >= 4:
            break

    if selected:
        return " ".join(selected)
    return clean[:max_chars]
