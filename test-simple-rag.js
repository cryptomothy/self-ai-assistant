#!/usr/bin/env node

/**
 * Script de test pour le RAG simple
 */

import { simpleRAGService } from './src/lib/server/simple-rag.js';

async function testSimpleRAG() {
	console.log('🧪 Test du système RAG simple...\n');

	try {
		// Charger les messages
		await simpleRAGService.loadMessages();
		
		// Obtenir les statistiques
		const stats = simpleRAGService.getStats();
		console.log(`📊 Messages chargés: ${stats.totalMessages}`);
		console.log(`✅ Système prêt: ${stats.isReady}\n`);

		// Tests de recherche
		const testQueries = [
			'salut comment ça va',
			'merci beaucoup',
			'bonne fête',
			'projet cool',
			'travail'
		];

		for (const query of testQueries) {
			console.log(`🔍 Recherche pour: "${query}"`);
			const results = await simpleRAGService.searchSimilarMessages(query, 3);
			
			if (results.length > 0) {
				console.log(`   ✅ ${results.length} résultats trouvés:`);
				results.forEach((result, index) => {
					const score = (result.similarity * 100).toFixed(1);
					const content = result.message.content.substring(0, 60);
					console.log(`   ${index + 1}. [${score}%] "${content}${result.message.content.length > 60 ? '...' : ''}"`);
				});
			} else {
				console.log('   ❌ Aucun résultat trouvé');
			}
			console.log('');
		}

		// Échantillon de messages
		console.log('📝 Échantillon de messages dans la base:');
		const samples = simpleRAGService.getSampleMessages(5);
		samples.forEach((msg, index) => {
			console.log(`   ${index + 1}. [${msg.date}] "${msg.content.substring(0, 80)}${msg.content.length > 80 ? '...' : ''}"`);
		});

		console.log('\n🎉 Test terminé avec succès!');
		console.log('💡 Le système RAG simple fonctionne et peut être utilisé dans l\'interface.');
		
	} catch (error) {
		console.error('\n❌ Erreur lors du test:', error.message);
		process.exit(1);
	}
}

// Exécuter le test
testSimpleRAG();
