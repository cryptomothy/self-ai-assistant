#!/usr/bin/env python3
"""
Script pour filtrer les messages de VOTRE_NOM depuis les dossiers gchat et messenger
"""

import json
import os
from pathlib import Path
from typing import Dict, List, Any

USER_NAME = "VOTRE_NOM"

def filter_messenger_messages(input_dir: Path, output_dir: Path) -> None:
    """
    Filtre les messages Messenger où sender_name = USER_NAME
    """
    print(f"Filtrage des messages Messenger depuis {input_dir}")
    
    total_files = 0
    filtered_files = 0
    total_messages = 0
    filtered_messages = 0
    
    for json_file in input_dir.glob("message_*.json"):
        total_files += 1
        print(f"Traitement de {json_file.name}...")
        
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            if 'messages' not in data:
                print(f"  Aucun champ 'messages' trouvé dans {json_file.name}")
                continue
            
            original_count = len(data['messages'])
            total_messages += original_count
            
            # Filtrer les messages de VOTRE_NOM
            filtered_msgs = [
                msg for msg in data['messages'] 
                if msg.get('sender_name') == USER_NAME
            ]
            
            if filtered_msgs:
                # Créer une nouvelle structure avec les messages filtrés
                filtered_data = data.copy()
                filtered_data['messages'] = filtered_msgs
                
                # Sauvegarder le fichier filtré
                output_file = output_dir / json_file.name
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(filtered_data, f, ensure_ascii=False, indent=2)
                
                filtered_files += 1
                filtered_messages += len(filtered_msgs)
                print(f"  {len(filtered_msgs)}/{original_count} messages de {USER_NAME} sauvegardés")
            else:
                print(f"  Aucun message de {USER_NAME} trouvé ({original_count} messages total)")
                
        except Exception as e:
            print(f"  Erreur lors du traitement de {json_file.name}: {e}")
    
    print(f"\nRésumé Messenger:")
    print(f"  Fichiers traités: {total_files}")
    print(f"  Fichiers avec messages de {USER_NAME}: {filtered_files}")
    print(f"  Messages total: {total_messages}")
    print(f"  Messages de {USER_NAME}: {filtered_messages}")

def filter_gchat_messages(input_dir: Path, output_dir: Path) -> None:
    """
    Filtre les messages GChat où creator.name = USER_NAME
    """
    print(f"\nFiltrage des messages GChat depuis {input_dir}")
    
    total_files = 0
    filtered_files = 0
    total_messages = 0
    filtered_messages = 0
    
    for json_file in input_dir.glob("messages_*.json"):
        total_files += 1
        print(f"Traitement de {json_file.name}...")
        
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            if 'messages' not in data:
                print(f"  Aucun champ 'messages' trouvé dans {json_file.name}")
                continue
            
            original_count = len(data['messages'])
            total_messages += original_count
            
            # Filtrer les messages de VOTRE_NOM
            filtered_msgs = []
            for msg in data['messages']:
                creator = msg.get('creator', {})
                if isinstance(creator, dict) and creator.get('name') == USER_NAME:
                    filtered_msgs.append(msg)
            
            if filtered_msgs:
                # Créer une nouvelle structure avec les messages filtrés
                filtered_data = data.copy()
                filtered_data['messages'] = filtered_msgs
                
                # Sauvegarder le fichier filtré
                output_file = output_dir / json_file.name
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(filtered_data, f, ensure_ascii=False, indent=2)
                
                filtered_files += 1
                filtered_messages += len(filtered_msgs)
                print(f"  {len(filtered_msgs)}/{original_count} messages de {USER_NAME} sauvegardés")
            else:
                print(f"  Aucun message de {USER_NAME} trouvé ({original_count} messages total)")
                
        except Exception as e:
            print(f"  Erreur lors du traitement de {json_file.name}: {e}")
    
    print(f"\nRésumé GChat:")
    print(f"  Fichiers traités: {total_files}")
    print(f"  Fichiers avec messages de {USER_NAME}: {filtered_files}")
    print(f"  Messages total: {total_messages}")
    print(f"  Messages de {USER_NAME}: {filtered_messages}")

def main():
    """Fonction principale"""
    base_dir = Path("/Users/timothy.kotzerke/Documents/Projets/test-ai/messages")
    
    # Dossiers source
    messenger_input = base_dir / "training_unfiltered" / "messenger"
    gchat_input = base_dir / "training_unfiltered" / "gchat"
    
    # Dossiers de destination
    messenger_output = base_dir / "training_filtered" / "messenger"
    gchat_output = base_dir / "training_filtered" / "gchat"
    
    # Vérifier que les dossiers source existent
    if not messenger_input.exists():
        print(f"Erreur: Le dossier {messenger_input} n'existe pas")
        return
    
    if not gchat_input.exists():
        print(f"Erreur: Le dossier {gchat_input} n'existe pas")
        return
    
    # Créer les dossiers de destination s'ils n'existent pas
    messenger_output.mkdir(parents=True, exist_ok=True)
    gchat_output.mkdir(parents=True, exist_ok=True)
    
    print("=== Filtrage des messages de {USER_NAME} ===")
    
    # Filtrer les messages Messenger
    filter_messenger_messages(messenger_input, messenger_output)
    
    # Filtrer les messages GChat
    filter_gchat_messages(gchat_input, gchat_output)
    
    print("\n=== Filtrage terminé ===")

if __name__ == "__main__":
    main()
