#!/usr/bin/env node

/**
 * Script d'initialisation simplifié pour générer l'index des embeddings
 * Version Node.js pure pour éviter les problèmes de dépendances
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

console.log('🚀 Initialisation du système RAG...\n');

try {
	// Charger les messages
	const dataPath = join(process.cwd(), 'training_data', 'training_unified', 'all_messages_unified.json');
	
	if (!existsSync(dataPath)) {
		throw new Error(`Fichier de données non trouvé: ${dataPath}`);
	}

	console.log('📚 Chargement des messages unifiés...');
	const data = JSON.parse(readFileSync(dataPath, 'utf-8'));
	const allMessages = data.messages || [];
	
	// Filtrer les messages
	const messages = allMessages.filter(msg => 
		msg.content && 
		msg.content.trim().length > 3 &&
		!msg.content.includes('has joined the channel') &&
		!msg.content.includes('has left the channel')
	);

	console.log(`✅ ${messages.length} messages chargés et filtrés`);
	
	// Créer un index simple sans embeddings pour l'instant
	const simpleIndex = {
		generated_at: new Date().toISOString(),
		total_messages: messages.length,
		messages: messages.slice(0, 100), // Prendre seulement les 100 premiers pour tester
		note: "Index simplifié pour test - embeddings à générer plus tard"
	};

	const indexPath = join(process.cwd(), 'training_data', 'simple_message_index.json');
	writeFileSync(indexPath, JSON.stringify(simpleIndex, null, 2));
	
	console.log(`💾 Index simple créé: ${indexPath}`);
	console.log(`📊 ${simpleIndex.messages.length} messages indexés`);
	
	// Afficher quelques exemples
	console.log('\n📝 Exemples de messages:');
	simpleIndex.messages.slice(0, 5).forEach((msg, index) => {
		console.log(`   ${index + 1}. [${msg.date}] "${msg.content.substring(0, 60)}${msg.content.length > 60 ? '...' : ''}"`);
	});

	console.log('\n🎉 Index simple créé avec succès!');
	console.log('💡 Vous pouvez maintenant tester l\'interface avec des données réelles.');
	console.log('⚠️  Note: Les embeddings seront générés plus tard quand le problème sharp sera résolu.');
	
} catch (error) {
	console.error('\n❌ Erreur lors de l\'initialisation:', error.message);
	process.exit(1);
}
