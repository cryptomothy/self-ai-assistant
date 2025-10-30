#!/usr/bin/env python3

USER_NAME = "VOTRE_NOM"

"""
Script pour nettoyer et optimiser les messages filtrés de USER_NAME
"""

import json
import os
import re
from pathlib import Path
from typing import Dict, List, Any, Tuple

def fix_encoding(text: str) -> str:
    """
    Corrige les problèmes d'encodage courants
    """
    if not text:
        return text
    
    # Corrections d'encodage courantes
    replacements = {
        'Ã©': 'é', 'Ã¨': 'è', 'Ãª': 'ê', 'Ã«': 'ë',
        'Ã¡': 'á', 'Ã ': 'à', 'Ã¢': 'â', 'Ã¤': 'ä',
        'Ã­': 'í', 'Ã¬': 'ì', 'Ã®': 'î', 'Ã¯': 'ï',
        'Ã³': 'ó', 'Ã²': 'ò', 'Ã´': 'ô', 'Ã¶': 'ö',
        'Ãº': 'ú', 'Ã¹': 'ù', 'Ã»': 'û', 'Ã¼': 'ü',
        'Ã§': 'ç', 'Ã±': 'ñ', 'Ã': 'À', 'Ã‰': 'É',
        'â€™': "'", 'â€œ': '"', 'â€': '"', 'â€¦': '...',
        'â€"': '—', 'â€"': '–'
    }
    
    for old, new in replacements.items():
        text = text.replace(old, new)
    
    return text

def is_system_message(message: Dict[str, Any], platform: str) -> bool:
    """
    Détermine si un message est un message système à supprimer
    """
    if platform == "messenger":
        content = message.get("content", "")
    else:  # gchat
        content = message.get("text", "")
    
    if not content:
        return True
    
    # Patterns de messages système
    system_patterns = [
        r"@\w+ has joined the (channel|group)",
        r"has joined the group",
        r"set the channel's purpose:",
        r"changed the group name",
        r"added \w+ to the group",
        r"left the group",
        r"removed \w+ from the group",
        r"^@\w+$",  # Mentions seules
        r"^\s*$",   # Messages vides
    ]
    
    for pattern in system_patterns:
        if re.search(pattern, content, re.IGNORECASE):
            return True
    
    return False

def is_meaningful_message(content: str) -> bool:
    """
    Détermine si un message a du contenu significatif
    """
    if not content or not content.strip():
        return False
    
    # Supprimer les espaces et caractères spéciaux pour évaluer
    clean_content = re.sub(r'[^\w\s]', '', content.strip())
    
    # Messages trop courts (moins de 2 caractères alphanumériques)
    if len(clean_content) < 2:
        return False
    
    # Messages qui sont juste des emojis ou caractères spéciaux
    if re.match(r'^[\s\U0001F600-\U0001F64F\U0001F300-\U0001F5FF\U0001F680-\U0001F6FF\U0001F1E0-\U0001F1FF\u2600-\u26FF\u2700-\u27BF]+$', content):
        return False
    
    return True

def clean_messenger_message(message: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nettoie un message Messenger en gardant seulement les champs essentiels
    """
    content = message.get("content", "")
    
    if not content:
        return None
    
    # Corriger l'encodage
    content = fix_encoding(content)
    
    # Vérifier si c'est un message système ou non significatif
    if is_system_message(message, "messenger") or not is_meaningful_message(content):
        return None
    
    # Nettoyer le contenu
    content = re.sub(r'\s+', ' ', content.strip())  # Normaliser les espaces
    
    return {
        "content": content,
        "timestamp_ms": message.get("timestamp_ms")
    }

def clean_gchat_message(message: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nettoie un message GChat en gardant seulement les champs essentiels
    """
    text = message.get("text", "")
    
    if not text:
        return None
    
    # Corriger l'encodage
    text = fix_encoding(text)
    
    # Vérifier si c'est un message système ou non significatif
    if is_system_message(message, "gchat") or not is_meaningful_message(text):
        return None
    
    # Nettoyer le contenu
    text = re.sub(r'\s+', ' ', text.strip())  # Normaliser les espaces
    
    # Simplifier la date (garder juste la date, pas l'heure complète)
    created_date = message.get("created_date", "")
    if created_date:
        # Extraire juste la date (format: "Thursday, December 7, 2023 at 3:18:30 PM UTC")
        date_match = re.search(r'(\w+, \w+ \d+, \d+)', created_date)
        if date_match:
            created_date = date_match.group(1)
    
    return {
        "text": text,
        "created_date": created_date
    }

def clean_messenger_file(input_file: Path, output_file: Path) -> Tuple[int, int]:
    """
    Nettoie un fichier Messenger et retourne (messages_originaux, messages_nettoyés)
    """
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if 'messages' not in data:
            return 0, 0
        
        original_count = len(data['messages'])
        cleaned_messages = []
        
        for message in data['messages']:
            cleaned_msg = clean_messenger_message(message)
            if cleaned_msg:
                cleaned_messages.append(cleaned_msg)
        
        if cleaned_messages:
            cleaned_data = {
                "messages": cleaned_messages
            }
            
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(cleaned_data, f, ensure_ascii=False, indent=2)
            
            return original_count, len(cleaned_messages)
        
        return original_count, 0
        
    except Exception as e:
        print(f"  Erreur lors du nettoyage de {input_file.name}: {e}")
        return 0, 0

def clean_gchat_file(input_file: Path, output_file: Path) -> Tuple[int, int]:
    """
    Nettoie un fichier GChat et retourne (messages_originaux, messages_nettoyés)
    """
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if 'messages' not in data:
            return 0, 0
        
        original_count = len(data['messages'])
        cleaned_messages = []
        
        for message in data['messages']:
            cleaned_msg = clean_gchat_message(message)
            if cleaned_msg:
                cleaned_messages.append(cleaned_msg)
        
        if cleaned_messages:
            cleaned_data = {
                "messages": cleaned_messages
            }
            
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(cleaned_data, f, ensure_ascii=False, indent=2)
            
            return original_count, len(cleaned_messages)
        
        return original_count, 0
        
    except Exception as e:
        print(f"  Erreur lors du nettoyage de {input_file.name}: {e}")
        return 0, 0

def clean_messenger_data(input_dir: Path, output_dir: Path) -> Dict[str, int]:
    """
    Nettoie tous les fichiers Messenger
    """
    print(f"Nettoyage des données Messenger depuis {input_dir}")
    
    stats = {
        'files_processed': 0,
        'files_saved': 0,
        'original_messages': 0,
        'cleaned_messages': 0
    }
    
    for json_file in input_dir.glob("message_*.json"):
        stats['files_processed'] += 1
        print(f"Nettoyage de {json_file.name}...")
        
        output_file = output_dir / json_file.name
        original, cleaned = clean_messenger_file(json_file, output_file)
        
        stats['original_messages'] += original
        stats['cleaned_messages'] += cleaned
        
        if cleaned > 0:
            stats['files_saved'] += 1
            print(f"  {cleaned}/{original} messages conservés")
        else:
            print(f"  Aucun message conservé ({original} messages originaux)")
    
    return stats

def clean_gchat_data(input_dir: Path, output_dir: Path) -> Dict[str, int]:
    """
    Nettoie tous les fichiers GChat
    """
    print(f"\nNettoyage des données GChat depuis {input_dir}")
    
    stats = {
        'files_processed': 0,
        'files_saved': 0,
        'original_messages': 0,
        'cleaned_messages': 0
    }
    
    for json_file in input_dir.glob("messages_*.json"):
        stats['files_processed'] += 1
        print(f"Nettoyage de {json_file.name}...")
        
        output_file = output_dir / json_file.name
        original, cleaned = clean_gchat_file(json_file, output_file)
        
        stats['original_messages'] += original
        stats['cleaned_messages'] += cleaned
        
        if cleaned > 0:
            stats['files_saved'] += 1
            print(f"  {cleaned}/{original} messages conservés")
        else:
            print(f"  Aucun message conservé ({original} messages originaux)")
    
    return stats

def generate_report(messenger_stats: Dict[str, int], gchat_stats: Dict[str, int], output_dir: Path):
    """
    Génère un rapport de nettoyage
    """
    total_original = messenger_stats['original_messages'] + gchat_stats['original_messages']
    total_cleaned = messenger_stats['cleaned_messages'] + gchat_stats['cleaned_messages']
    reduction_percent = ((total_original - total_cleaned) / total_original * 100) if total_original > 0 else 0
    
    report = f"""# Rapport de nettoyage des messages - {Path().cwd().name}

## Résumé global
- **Messages originaux** : {total_original:,}
- **Messages nettoyés** : {total_cleaned:,}
- **Messages supprimés** : {total_original - total_cleaned:,}
- **Réduction** : {reduction_percent:.1f}%

## Détails Messenger
- Fichiers traités : {messenger_stats['files_processed']}
- Fichiers sauvegardés : {messenger_stats['files_saved']}
- Messages originaux : {messenger_stats['original_messages']:,}
- Messages nettoyés : {messenger_stats['cleaned_messages']:,}
- Réduction : {((messenger_stats['original_messages'] - messenger_stats['cleaned_messages']) / messenger_stats['original_messages'] * 100) if messenger_stats['original_messages'] > 0 else 0:.1f}%

## Détails GChat
- Fichiers traités : {gchat_stats['files_processed']}
- Fichiers sauvegardés : {gchat_stats['files_saved']}
- Messages originaux : {gchat_stats['original_messages']:,}
- Messages nettoyés : {gchat_stats['cleaned_messages']:,}
- Réduction : {((gchat_stats['original_messages'] - gchat_stats['cleaned_messages']) / gchat_stats['original_messages'] * 100) if gchat_stats['original_messages'] > 0 else 0:.1f}%

## Optimisations appliquées
1. **Suppression des métadonnées** : Champs techniques non essentiels
2. **Filtrage des messages système** : Messages de join/leave, changements de statut
3. **Correction d'encodage** : Caractères spéciaux corrigés
4. **Normalisation du texte** : Espaces multiples supprimés
5. **Filtrage du contenu vide** : Messages trop courts ou sans contenu significatif

## Structure des données nettoyées

### Messenger
```json
{{
  "messages": [
    {{
      "content": "message nettoyé",
      "timestamp_ms": 1685630551534
    }}
  ]
}}
```

### GChat
```json
{{
  "messages": [
    {{
      "text": "message nettoyé",
      "created_date": "Thursday, December 7, 2023"
    }}
  ]
}}
```
"""
    
    report_file = output_dir / "cleaning_report.md"
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(report)
    
    print(f"\n📊 Rapport sauvegardé dans {report_file}")

def main():
    """Fonction principale"""
    base_dir = Path("/Users/timothy.kotzerke/Documents/Projets/test-ai/messages")
    
    # Dossiers source (données filtrées)
    messenger_input = base_dir / "training_filtered" / "messenger"
    gchat_input = base_dir / "training_filtered" / "gchat"
    
    # Dossiers de destination (données nettoyées)
    cleaned_base = base_dir / "training_cleaned"
    messenger_output = cleaned_base / "messenger"
    gchat_output = cleaned_base / "gchat"
    
    # Vérifier que les dossiers source existent
    if not messenger_input.exists():
        print(f"Erreur: Le dossier {messenger_input} n'existe pas")
        return
    
    if not gchat_input.exists():
        print(f"Erreur: Le dossier {gchat_input} n'existe pas")
        return
    
    # Créer les dossiers de destination
    messenger_output.mkdir(parents=True, exist_ok=True)
    gchat_output.mkdir(parents=True, exist_ok=True)
    
    print("=== Nettoyage et optimisation des messages ===")
    
    # Nettoyer les données
    messenger_stats = clean_messenger_data(messenger_input, messenger_output)
    gchat_stats = clean_gchat_data(gchat_input, gchat_output)
    
    # Générer le rapport
    generate_report(messenger_stats, gchat_stats, cleaned_base)
    
    print("\n=== Nettoyage terminé ===")
    print(f"Données nettoyées sauvegardées dans : {cleaned_base}")

if __name__ == "__main__":
    main()
