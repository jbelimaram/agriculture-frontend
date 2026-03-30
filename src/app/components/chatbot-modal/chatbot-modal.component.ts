import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ChatbotService } from '../../services/chatbot.service';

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

    this.messages.push({
      text: message,
      sender: 'user',
      timestamp: new Date()
    });
    this.userInput = '';
    this.scrollToBottom();

    this.isLoading = true;
    setTimeout(() => {
      const response = this.getBotResponse(message);
      this.messages.push({
        text: response,
        sender: 'bot',
        timestamp: new Date()
      });
      this.isLoading = false;
      this.scrollToBottom();
      this.hasNewResponse = true;
    }, 1000);
  }

  private getBotResponse(question: string): string {
    const lowerQ = question.toLowerCase();
    
    if (lowerQ.includes('bonjour') || lowerQ.includes('salut')) {
      return 'Bonjour ! Comment puis-je vous aider aujourd\'hui ? 🌱';
    }
    
    if (lowerQ.includes('merci')) {
      return 'Je vous en prie ! N\'hésitez pas si vous avez d\'autres questions. 😊';
    }
    
    switch(this.page) {
      case 'dashboard':
        return 'Votre tableau de bord affiche les métriques en temps réel. Les données sont mises à jour toutes les 30 secondes. 📊';
      case 'diseases':
        return 'Pour analyser une maladie, prenez une photo de la plante avec l\'option "Analyser". Je vous guiderai ensuite. 📸';
      case 'irrigation':
        return 'L\'irrigation est gérée par IA. Actuellement, l\'humidité du sol est optimale. 💧';
      case 'history':
        return 'L\'historique montre toutes vos opérations. Vous pouvez filtrer par date. 📅';
      case 'forum':
        return 'Le forum vous permet d\'échanger avec d\'autres agriculteurs. 💬';
      default:
        return 'Je suis désolé, je ne peux pas répondre à cette question pour le moment. Pouvez-vous reformuler ? 🤔';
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