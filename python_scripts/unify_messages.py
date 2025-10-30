#!/usr/bin/env python3
"""
Script pour unifier les messages de Messenger et GChat dans un format standardisé
"""

import json
import os
import re
from pathlib import Path
from typing import Dict, List, Any, Tuple
from datetime import datetime

def parse_timestamp_ms(timestamp_ms: int) -> str:
    """
    Convertit un timestamp en millisecondes vers une date lisible
    """
    try:
        timestamp_s = timestamp_ms / 1000
        dt = datetime.fromtimestamp(timestamp_s)
        return dt.strftime("%Y-%m-%d %H:%M:%S")
    except:
        return "Unknown"

def parse_gchat_date(date_str: str) -> Tuple[str, str]:
    """
    Parse une date GChat et retourne (date_iso, date_readable)
    """
    try:
        # Format: "Thursday, December 7, 2023"
        if not date_str or date_str == "Unknown":
            return "Unknown", "Unknown"
        
        # Extraire juste la partie date
        date_match = re.search(r'(\w+), (\w+) (\d+), (\d+)', date_str)
        if date_match:
            weekday, month, day, year = date_match.groups()
            
            # Convertir le mois en numéro
            months = {
                'January': '01', 'February': '02', 'March': '03', 'April': '04',
                'May': '05', 'June': '06', 'July': '07', 'August': '08',
                'September': '09', 'October': '10', 'November': '11', 'December': '12'
            }
            
            month_num = months.get(month, '01')
            day_padded = day.zfill(2)
            
            iso_date = f"{year}-{month_num}-{day_padded}"
            readable_date = f"{year}-{month_num}-{day_padded} 00:00:00"
            
            return iso_date, readable_date
        
        return "Unknown", "Unknown"
    except:
        return "Unknown", "Unknown"

def unify_messenger_message(message: Dict[str, Any], file_id: str, msg_index: int) -> Dict[str, Any]:
    """
    Convertit un message Messenger vers le format unifié
    """
    content = message.get("content", "")
    timestamp_ms = message.get("timestamp_ms", 0)
    
    # Convertir le timestamp
    iso_date, readable_date = "", ""
    if timestamp_ms:
        readable_date = parse_timestamp_ms(timestamp_ms)
        iso_date = readable_date.split(" ")[0]  # Juste la date
    
    return {
        "id": f"messenger_{file_id}_{msg_index}",
        "platform": "messenger",
        "content": content,
        "timestamp": readable_date,
        "date": iso_date,
        "original_timestamp_ms": timestamp_ms
    }

def unify_gchat_message(message: Dict[str, Any], file_id: str, msg_index: int) -> Dict[str, Any]:
    """
    Convertit un message GChat vers le format unifié
    """
    content = message.get("text", "")
    created_date = message.get("created_date", "")
    
    # Parser la date
    iso_date, readable_date = parse_gchat_date(created_date)
    
    return {
        "id": f"gchat_{file_id}_{msg_index}",
        "platform": "gchat",
        "content": content,
        "timestamp": readable_date,
        "date": iso_date,
        "original_date": created_date
    }

def unify_messenger_file(input_file: Path, output_file: Path) -> Tuple[int, int]:
    """
    Unifie un fichier Messenger et retourne (messages_originaux, messages_unifiés)
    """
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if 'messages' not in data:
            return 0, 0
        
        original_count = len(data['messages'])
        unified_messages = []
        
        # Extraire l'ID du fichier (ex: message_2.json -> 2)
        file_id = input_file.stem.replace('message_', '')
        
        for i, message in enumerate(data['messages']):
            unified_msg = unify_messenger_message(message, file_id, i)
            unified_messages.append(unified_msg)
        
        if unified_messages:
            unified_data = {
                "source": "messenger",
                "file_id": file_id,
                "total_messages": len(unified_messages),
                "messages": unified_messages
            }
            
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(unified_data, f, ensure_ascii=False, indent=2)
            
            return original_count, len(unified_messages)
        
        return original_count, 0
        
    except Exception as e:
        print(f"  Erreur lors de l'unification de {input_file.name}: {e}")
        return 0, 0

def unify_gchat_file(input_file: Path, output_file: Path) -> Tuple[int, int]:
    """
    Unifie un fichier GChat et retourne (messages_originaux, messages_unifiés)
    """
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if 'messages' not in data:
            return 0, 0
        
        original_count = len(data['messages'])
        unified_messages = []
        
        # Extraire l'ID du fichier (ex: messages_2.json -> 2)
        file_id = input_file.stem.replace('messages_', '')
        
        for i, message in enumerate(data['messages']):
            unified_msg = unify_gchat_message(message, file_id, i)
            unified_messages.append(unified_msg)
        
        if unified_messages:
            unified_data = {
                "source": "gchat",
                "file_id": file_id,
                "total_messages": len(unified_messages),
                "messages": unified_messages
            }
            
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(unified_data, f, ensure_ascii=False, indent=2)
            
            return original_count, len(unified_messages)
        
        return original_count, 0
        
    except Exception as e:
        print(f"  Erreur lors de l'unification de {input_file.name}: {e}")
        return 0, 0

def unify_messenger_data(input_dir: Path, output_dir: Path) -> Dict[str, int]:
    """
    Unifie tous les fichiers Messenger
    """
    print(f"Unification des données Messenger depuis {input_dir}")
    
    stats = {
        'files_processed': 0,
        'files_saved': 0,
        'original_messages': 0,
        'unified_messages': 0
    }
    
    for json_file in sorted(input_dir.glob("message_*.json")):
        stats['files_processed'] += 1
        print(f"Unification de {json_file.name}...")
        
        output_file = output_dir / f"unified_{json_file.name}"
        original, unified = unify_messenger_file(json_file, output_file)
        
        stats['original_messages'] += original
        stats['unified_messages'] += unified
        
        if unified > 0:
            stats['files_saved'] += 1
            print(f"  {unified} messages unifiés")
        else:
            print(f"  Aucun message unifié")
    
    return stats

def unify_gchat_data(input_dir: Path, output_dir: Path) -> Dict[str, int]:
    """
    Unifie tous les fichiers GChat
    """
    print(f"\nUnification des données GChat depuis {input_dir}")
    
    stats = {
        'files_processed': 0,
        'files_saved': 0,
        'original_messages': 0,
        'unified_messages': 0
    }
    
    for json_file in sorted(input_dir.glob("messages_*.json")):
        stats['files_processed'] += 1
        print(f"Unification de {json_file.name}...")
        
        # Renommer pour cohérence (messages_2.json -> unified_messages_2.json)
        output_file = output_dir / f"unified_{json_file.name}"
        original, unified = unify_gchat_file(json_file, output_file)
        
        stats['original_messages'] += original
        stats['unified_messages'] += unified
        
        if unified > 0:
            stats['files_saved'] += 1
            print(f"  {unified} messages unifiés")
        else:
            print(f"  Aucun message unifié")
    
    return stats

def create_master_file(output_dir: Path, messenger_stats: Dict[str, int], gchat_stats: Dict[str, int]):
    """
    Crée un fichier maître avec tous les messages unifiés
    """
    print(f"\nCréation du fichier maître...")
    
    all_messages = []
    
    # Collecter tous les messages unifiés
    for json_file in sorted(output_dir.glob("unified_*.json")):
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
            for message in data.get('messages', []):
                all_messages.append(message)
                
        except Exception as e:
            print(f"  Erreur lors de la lecture de {json_file.name}: {e}")
    
    # Trier par date (les dates "Unknown" à la fin)
    def sort_key(msg):
        date = msg.get('date', 'Unknown')
        if date == 'Unknown':
            return '9999-12-31'  # Mettre à la fin
        return date
    
    all_messages.sort(key=sort_key)
    
    # Créer le fichier maître
    master_data = {
        "description": "Tous les messages de VOTRE_NOM unifiés",
        "total_messages": len(all_messages),
        "platforms": {
            "messenger": {
                "files": messenger_stats['files_saved'],
                "messages": messenger_stats['unified_messages']
            },
            "gchat": {
                "files": gchat_stats['files_saved'],
                "messages": gchat_stats['unified_messages']
            }
        },
        "date_range": {
            "earliest": all_messages[0]['date'] if all_messages else "Unknown",
            "latest": all_messages[-1]['date'] if all_messages else "Unknown"
        },
        "messages": all_messages
    }
    
    master_file = output_dir / "all_messages_unified.json"
    with open(master_file, 'w', encoding='utf-8') as f:
        json.dump(master_data, f, ensure_ascii=False, indent=2)
    
    print(f"  Fichier maître créé: {master_file}")
    print(f"  Total messages: {len(all_messages)}")

def generate_unification_report(messenger_stats: Dict[str, int], gchat_stats: Dict[str, int], output_dir: Path):
    """
    Génère un rapport d'unification
    """
    total_original = messenger_stats['original_messages'] + gchat_stats['original_messages']
    total_unified = messenger_stats['unified_messages'] + gchat_stats['unified_messages']
    
    report = f"""# Rapport d'unification des messages - VOTRE_NOM

## Résumé global
- **Messages originaux** : {total_original:,}
- **Messages unifiés** : {total_unified:,}
- **Taux de conservation** : {(total_unified/total_original*100) if total_original > 0 else 0:.1f}%

## Détails Messenger
- Fichiers traités : {messenger_stats['files_processed']}
- Fichiers unifiés : {messenger_stats['files_saved']}
- Messages originaux : {messenger_stats['original_messages']:,}
- Messages unifiés : {messenger_stats['unified_messages']:,}

## Détails GChat
- Fichiers traités : {gchat_stats['files_processed']}
- Fichiers unifiés : {gchat_stats['files_saved']}
- Messages originaux : {gchat_stats['original_messages']:,}
- Messages unifiés : {gchat_stats['unified_messages']:,}

## Format unifié

Chaque message suit cette structure standardisée :

```json
{{
  "id": "platform_fileId_messageIndex",
  "platform": "messenger|gchat",
  "content": "contenu du message",
  "timestamp": "2024-03-27 13:19:15",
  "date": "2024-03-27",
  "original_timestamp_ms": 1711540755000,  // Messenger seulement
  "original_date": "Wednesday, March 27, 2024"  // GChat seulement
}}
```

## Fichiers générés

1. **Fichiers individuels** : `unified_message_X.json` et `unified_messages_X.json`
2. **Fichier maître** : `all_messages_unified.json` (tous les messages triés par date)

## Avantages du format unifié

- ✅ **Cohérence** : Structure identique pour toutes les plateformes
- ✅ **Traçabilité** : ID unique pour chaque message
- ✅ **Chronologie** : Tri par date possible
- ✅ **Flexibilité** : Métadonnées originales préservées
- ✅ **Simplicité** : Format optimisé pour l'entraînement
"""
    
    report_file = output_dir / "unification_report.md"
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(report)
    
    print(f"\n📊 Rapport d'unification sauvegardé dans {report_file}")

def main():
    """Fonction principale"""
    base_dir = Path("/Users/timothy.kotzerke/Documents/Projets/test-ai/training_data")
    
    # Dossiers source (données nettoyées)
    messenger_input = base_dir / "training_cleaned" / "messenger"
    gchat_input = base_dir / "training_cleaned" / "gchat"
    
    # Dossier de destination (données unifiées)
    unified_output = base_dir / "training_unified"
    
    # Vérifier que les dossiers source existent
    if not messenger_input.exists():
        print(f"Erreur: Le dossier {messenger_input} n'existe pas")
        return
    
    if not gchat_input.exists():
        print(f"Erreur: Le dossier {gchat_input} n'existe pas")
        return
    
    # Créer le dossier de destination
    unified_output.mkdir(parents=True, exist_ok=True)
    
    print("=== Unification des messages vers un format standardisé ===")
    
    # Unifier les données
    messenger_stats = unify_messenger_data(messenger_input, unified_output)
    gchat_stats = unify_gchat_data(gchat_input, unified_output)
    
    # Créer le fichier maître
    create_master_file(unified_output, messenger_stats, gchat_stats)
    
    # Générer le rapport
    generate_unification_report(messenger_stats, gchat_stats, unified_output)
    
    print("\n=== Unification terminée ===")
    print(f"Données unifiées sauvegardées dans : {unified_output}")

if __name__ == "__main__":
    main()
