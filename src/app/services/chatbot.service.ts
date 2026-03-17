import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface ChatbotResponse {
  success: boolean;
  response: string;
  expert: string;
  source: string;
  timestamp: string;
  question?: string;
  confiance?: number;
  categorie?: string;
  sources?: string[];
}

export interface ChatbotRequest {
  question: string;
  context?: {
    page?: string;
    region?: string;
    culture?: string;
    userType?: 'senior' | 'young';
  };
}

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private apiUrl = 'http://localhost:8002/chat';

  constructor(private http: HttpClient) {}

  askQuestion(question: string, context?: any): Observable<ChatbotResponse> {
    // Déterminer le module en fonction de la page
    let module = 'general';
    if (context?.page) {
      const page = context.page.toLowerCase();
      if (page.includes('irrigation')) module = 'irrigation';
      else if (page.includes('maladie') || page.includes('disease')) module = 'maladies';
      else if (page.includes('rendement') || page.includes('dashboard')) module = 'rendement';
    }

    // Utiliser GET avec paramètre dans l'URL
    const apiUrl = `${this.apiUrl}/${module}?question=${encodeURIComponent(question)}`;

    return this.http.get<any>(apiUrl).pipe(
      map(response => {
        return {
          success: true,
          response: response.reponse || response.response || 'Désolé, je n\'ai pas compris',
          expert: 'Assistant IA Agriculture',
          source: response.categorie || 'base de connaissances',
          timestamp: new Date().toISOString(),
          question: question,
          confiance: response.trouve ? 0.9 : 0.5,
          categorie: response.categorie,
          sources: response.sources || []
        };
      })
    );
  }

  getQuickQuestions(page: string): string[] {
    const questions: { [key: string]: string[] } = {
      'diseases': [
        'Comment reconnaître le mildiou ?',
        'Traitement naturel pour les maladies fongiques ?',
        'Feuilles jaunes, que faire ?'
      ],
      'irrigation': [
        'Combien d\'eau pour les tomates ?',
        'Meilleur moment pour arroser ?',
        'Comment économiser l\'eau ?'
      ],
      'dashboard': [
        'Comment va ma ferme ?',
        'Prochaines tâches à faire ?',
        'Alertes importantes ?'
      ],
      'history': [
        'Que s\'est-il passé cette semaine ?',
        'Combien d\'irrigation en juillet ?',
        'Problèmes récurrents ?'
      ],
      'forum': [
        'Comment poser une bonne question ?',
        'Qui sont les experts vérifiés ?',
        'Comment aider la communauté ?'
      ]
    };
    return questions[page] || ['Comment puis-je vous aider ?'];
  }
}