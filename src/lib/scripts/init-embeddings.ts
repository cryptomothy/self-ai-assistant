#!/usr/bin/env node

/**
 * Script d'initialisation pour générer l'index des embeddings
 * À exécuter une seule fois pour préparer les données RAG
 */

import { messageIndexService } from '../server/message-index';

async function initializeEmbeddings() {
	console.log('🚀 Initialisation du système RAG...\n');

	try {
		// Charger et indexer tous les messages
		console.log('📚 Chargement des messages...');
		await messageIndexService.loadOrCreateIndex();

		// Afficher les statistiques
		const stats = messageIndexService.getStats();
		console.log('\n📊 Statistiques finales:');
		console.log(`   • Messages chargés: ${stats.totalMessages}`);
		console.log(`   • Embeddings générés: ${stats.totalEmbeddings}`);
		console.log(`   • Système prêt: ${stats.isReady ? '✅' : '❌'}`);

		// Test de recherche
		console.log('\n🔍 Test de recherche...');
		const testResults = await messageIndexService.searchSimilarMessages('salut comment ça va', 3);

		if (testResults.length > 0) {
			console.log('✅ Test de recherche réussi!');
			console.log('\nExemples trouvés:');
			testResults.forEach((result, index) => {
				console.log(
					`   ${index + 1}. [${(result.similarity * 100).toFixed(1)}%] "${result.message.content.substring(0, 80)}${result.message.content.length > 80 ? '...' : ''}"`
				);
			});
		} else {
			console.log('⚠️ Aucun résultat trouvé pour le test');
		}

		console.log('\n🎉 Initialisation terminée avec succès!');
		console.log("💡 Le système RAG est maintenant prêt à être utilisé dans l'API chat.");
	} catch (error) {
		console.error("\n❌ Erreur lors de l'initialisation:", error);
		process.exit(1);
	}
}

// Exécuter le script si appelé directement
if (require.main === module) {
	initializeEmbeddings()
		.then(() => process.exit(0))
		.catch((error) => {
			console.error('Erreur fatale:', error);
			process.exit(1);
		});
}

export { initializeEmbeddings };
