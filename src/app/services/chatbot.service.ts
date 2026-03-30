import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ChatbotResponse {
  success: boolean;
  response: string;
  expert: string;
  source: string;
  timestamp: string;
  question?: string;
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
  private apiUrl = 'http://localhost:8001/api/chatbot/ask';  // Ton backend Python

  constructor(private http: HttpClient) {}

  askQuestion(question: string, context?: any): Observable<ChatbotResponse> {
    const request: ChatbotRequest = {
      question: question,
      context: context
    };

    return this.http.post<ChatbotResponse>(this.apiUrl, request);
  }

  // Questions rapides pré-définies par page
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