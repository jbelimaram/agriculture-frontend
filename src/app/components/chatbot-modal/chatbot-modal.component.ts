import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ChatbotService } from '../../services/chatbot.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chatbot-modal',
  templateUrl: './chatbot-modal.component.html',
  styleUrls: ['./chatbot-modal.component.scss'],
  standalone: false
})
export class ChatbotModalComponent implements OnInit, OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() page: string = 'dashboard';
  @Output() closeModal = new EventEmitter<void>();

  @ViewChild('scrollMe') private messagesScrollContainer!: ElementRef;

  messages: Array<{text: string, sender: 'user' | 'bot', timestamp: Date}> = [];
  userInput: string = '';
  isLoading: boolean = false;
  quickQuestions: string[] = [];
  hasNewResponse: boolean = false;
  currentTime: Date = new Date();
  welcomeMessage: string = '';

  private subscriptions: Subscription = new Subscription();
  private timeInterval: any;

  constructor(private chatbotService: ChatbotService) {}

  ngOnInit() {
    this.quickQuestions = this.chatbotService.getQuickQuestions(this.page);
    this.setWelcomeMessage();
    this.startTimeUpdates();
  }

  ngOnDestroy() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    this.subscriptions.unsubscribe();
  }

  private setWelcomeMessage() {
    const messages: {[key: string]: string} = {
      'dashboard': 'Bonjour ! Je suis votre assistant agricole. Comment puis-je vous aider avec votre ferme aujourd\'hui ? 😊',
      'diseases': 'Bonjour ! Je suis spécialiste en maladies des plantes. Quelle culture vous préoccupe ? 🔍',
      'irrigation': 'Bonjour ! Je vous conseille sur l\'irrigation. Quelle est votre question ? 💧',
      'history': 'Bonjour ! Je peux analyser l\'historique de votre ferme. 📊',
      'forum': 'Bonjour ! Je suis là pour vous guider sur le forum. 💬'
    };
    this.welcomeMessage = messages[this.page] || 'Bonjour ! Je suis votre assistant agricole. Comment puis-je vous aider ? 🌱';
  }

  private startTimeUpdates() {
    this.timeInterval = setInterval(() => {
      this.currentTime = new Date();
    }, 60000);
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.hasNewResponse = false;
      setTimeout(() => this.scrollToBottom(), 100);
    }
  }

  close() {
    this.isOpen = false;
    this.closeModal.emit();
  }

  sendMessage(question?: string) {
    const message = question || this.userInput.trim();
    if (!message) return;

    // Ajouter le message utilisateur
    this.messages.push({
      text: message,
      sender: 'user',
      timestamp: new Date()
    });
    this.userInput = '';
    this.scrollToBottom();

    // Envoyer à l'API
    this.isLoading = true;

    // Créer le contexte avec la page
    const context = {
      page: this.page,
      region: 'tunisie',
      userType: 'young' as const
    };

    const askSub = this.chatbotService.askQuestion(message, context).subscribe({
      next: (response) => {
        // Ajouter la réponse du bot
        this.messages.push({
          text: response.response,
          sender: 'bot',
          timestamp: new Date()
        });
        this.isLoading = false;
        this.scrollToBottom();
        this.hasNewResponse = true;
      },
      error: (error) => {
        console.error('Erreur chatbot:', error);
        
        // Message d'erreur personnalisé selon le type d'erreur
        let errorMessage = "Désolé, je n'ai pas pu répondre pour le moment.";
        
        if (error.status === 0) {
          errorMessage = "❌ L'assistant n'est pas accessible. Vérifie que le serveur est lancé (python app.py).";
        } else if (error.status === 404) {
          errorMessage = "❌ API non trouvée. Vérifie l'URL dans le service.";
        } else if (error.status === 500) {
          errorMessage = "❌ Erreur serveur. Vérifie les logs de l'API.";
        }
        
        this.messages.push({
          text: errorMessage,
          sender: 'bot',
          timestamp: new Date()
        });
        this.isLoading = false;
        this.scrollToBottom();
      }
    });

    this.subscriptions.add(askSub);
  }

  /**
   * Copie le texte dans le presse-papiers
   * @param text Le texte à copier
   */
  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      console.log('✅ Réponse copiée dans le presse-papiers');
      
      // Optionnel : Ajouter un retour visuel (changement temporaire du bouton)
      // Tu pourrais émettre un événement ou montrer un tooltip
      
    }).catch(err => {
      console.error('❌ Erreur lors de la copie:', err);
      
      // Fallback pour les anciens navigateurs
      this.fallbackCopyToClipboard(text);
    });
  }

  /**
   * Méthode de secours pour la copie (navigateurs plus anciens)
   */
  private fallbackCopyToClipboard(text: string): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      console.log('✅ Copie réussie (fallback)');
    } catch (err) {
      console.error('❌ Échec de la copie (fallback):', err);
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.messagesScrollContainer) {
        const element = this.messagesScrollContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    }, 100);
  }
}