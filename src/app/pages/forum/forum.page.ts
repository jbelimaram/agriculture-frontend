import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

interface TopicImage {
  id: number;
  url: string;
  caption?: string;
}

interface Topic {
  id: number;
  title: string;
  excerpt: string;
  fullContent: string;
  category: 'irrigation' | 'diseases';
  author: string;
  authorId: string;        // NOUVEAU : ID de l'utilisateur qui a créé le sujet
  replies: number;
  views: number;
  solved: boolean;
  date: string;
  images?: TopicImage[];
}

interface Reply {
  id: number;
  topicId: number;
  author: string;
  content: string;
  date: string;
  helpfulCount: number;
  images?: TopicImage[];   // Pour plus tard si vous voulez ajouter des images aux réponses
}

@Component({
  selector: 'app-forum',
  templateUrl: './forum.page.html',
  styleUrls: ['./forum.page.scss'],
  standalone: false
})
export class ForumPage implements OnInit {
  // Langue courante
  currentLang: string = 'fr';

  // Variables d'état
  searchTerm = '';
  currentCategory = 'all';
  currentSort = 'recent';
  currentPageNum = 1;
  itemsPerPage = 5;
  totalPages = 1;
  
  // Navigation
  activeRoute = 'forum';
  currentYear = new Date().getFullYear();
  
  // ===== NOUVEAU : GESTION UTILISATEUR =====
  isAdmin: boolean = false;
  currentUserId: string = '';
  currentUserName: string = '';
  
  // Modal nouveau sujet
  showTopicModal = false;
  newTopic = {
    title: '',
    category: '' as 'irrigation' | 'diseases' | '',
    content: ''
  };
  selectedImages: File[] = [];
  imagePreviews: string[] = [];

  // Modal détail sujet
  showTopicDetailModal = false;
  selectedTopic: Topic | null = null;
  topicReplies: Reply[] = [];
  newReplyContent = '';

  // Modal image agrandie
  selectedImageUrl: string | null = null;
  selectedImageCaption: string | null = null;

  // Modal confirmation suppression
  showDeleteConfirmModal = false;
  topicToDelete: Topic | null = null;

  // Données des sujets (AVEC authorId ajouté)
  topicsData: Topic[] = [
    {
      id: 1,
      title: "FORUM.TOPICS_DATA.TOMATO_MILDEW.TITLE",
      excerpt: "FORUM.TOPICS_DATA.TOMATO_MILDEW.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.TOMATO_MILDEW.CONTENT",
      category: "diseases",
      author: "Karim Ben Salah",
      authorId: "user1",        // NOUVEAU
      replies: 8,
      views: 145,
      solved: true,
      date: "2025-10-15",
      images: [
        { id: 1, url: 'assets/photos/tomate1.jpg', caption: 'Feuilles de tomate atteintes' },
        { id: 2, url: 'assets/photos/tomate2.jpg', caption: 'Taches brunes sur les feuilles' }
      ]
    },
    {
      id: 2,
      title: "FORUM.TOPICS_DATA.IRRIGATION_OPTIMIZATION.TITLE",
      excerpt: "FORUM.TOPICS_DATA.IRRIGATION_OPTIMIZATION.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.IRRIGATION_OPTIMIZATION.CONTENT",
      category: "irrigation",
      author: "Fatma Trabelsi",
      authorId: "user2",        // NOUVEAU
      replies: 12,
      views: 210,
      solved: false,
      date: "2025-10-18",
      images: [
        { id: 3, url: 'assets/photos/irrigation1.jpg', caption: 'Système d\'irrigation actuel' }
      ]
    },
    {
      id: 3,
      title: "FORUM.TOPICS_DATA.DRIP_AUTOMATION.TITLE",
      excerpt: "FORUM.TOPICS_DATA.DRIP_AUTOMATION.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.DRIP_AUTOMATION.CONTENT",
      category: "irrigation",
      author: "Tarek Gharbi",
      authorId: "user3",        // NOUVEAU
      replies: 15,
      views: 180,
      solved: false,
      date: "2025-10-23"
    },
    {
      id: 4,
      title: "FORUM.TOPICS_DATA.CITRUS_PESTS.TITLE",
      excerpt: "FORUM.TOPICS_DATA.CITRUS_PESTS.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.CITRUS_PESTS.CONTENT",
      category: "diseases",
      author: "Leila Mabrouk",
      authorId: "user4",        // NOUVEAU
      replies: 10,
      views: 156,
      solved: true,
      date: "2025-10-24",
      images: [
        { id: 4, url: 'assets/photos/agrumes1.jpg', caption: 'Feuilles d\'oranger attaquées' },
        { id: 5, url: 'assets/photos/agrumes2.jpg', caption: 'Cochenilles sur les branches' }
      ]
    },
    {
      id: 5,
      title: "FORUM.TOPICS_DATA.SPRINKLER_ISSUE.TITLE",
      excerpt: "FORUM.TOPICS_DATA.SPRINKLER_ISSUE.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.SPRINKLER_ISSUE.CONTENT",
      category: "irrigation",
      author: "Mohamed Ali",
      authorId: "user5",        // NOUVEAU
      replies: 6,
      views: 98,
      solved: false,
      date: "2025-10-25"
    },
    {
      id: 6,
      title: "FORUM.TOPICS_DATA.VINE_FUNGUS.TITLE",
      excerpt: "FORUM.TOPICS_DATA.VINE_FUNGUS.EXCERPT",
      fullContent: "FORUM.TOPICS_DATA.VINE_FUNGUS.CONTENT",
      category: "diseases",
      author: "Sophie Martin",
      authorId: "user6",        // NOUVEAU
      replies: 15,
      views: 189,
      solved: false,
      date: "2025-10-26",
      images: [
        { id: 6, url: 'assets/photos/vigne1.jpg', caption: 'Vigne avec oïdium' }
      ]
    }
  ];

  // Données des réponses
  repliesData: Reply[] = [
    { id: 1, topicId: 1, author: "Ahmed Expert", content: "FORUM.REPLIES_DATA.MILDEW_GARLIC", date: "2025-10-16", helpfulCount: 12 },
    { id: 2, topicId: 1, author: "Fatima Agricultrice", content: "FORUM.REPLIES_DATA.MILDEW_MILK", date: "2025-10-17", helpfulCount: 8 },
    { id: 3, topicId: 2, author: "Ingénieur Irrigation", content: "FORUM.REPLIES_DATA.DRIP_ADVICE", date: "2025-10-19", helpfulCount: 15 },
    { id: 4, topicId: 2, author: "Technicien Agricole", content: "FORUM.REPLIES_DATA.MULCHING", date: "2025-10-20", helpfulCount: 10 },
    { id: 5, topicId: 3, author: "Utilisateur IoT", content: "FORUM.REPLIES_DATA.IOT_EXPERIENCE", date: "2025-10-24", helpfulCount: 7 }
  ];

  // Données modifiables
  filteredTopics: Topic[] = [];
  paginatedTopics: Topic[] = [];

  constructor(
    private toastController: ToastController,
    private router: Router,
    private translationService: TranslationService,
    private translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
    
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      const url = event.urlAfterRedirects || event.url;
      this.setActiveRouteFromUrl(url);
    });
  }

  ngOnInit() {
    this.checkUserStatus();  // NOUVEAU : Vérifier le statut de l'utilisateur
    this.filterTopics();
    this.setActiveRouteFromUrl(this.router.url);
  }

  // ===== NOUVEAU : VÉRIFICATION DU STATUT UTILISATEUR =====
  checkUserStatus() {
    // Récupérer l'utilisateur connecté depuis localStorage
    const userStr = localStorage.getItem('current_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        this.currentUserId = user.id || user.email || 'user1';
        this.currentUserName = user.name || user.email || 'Utilisateur';
        // Vérifier si l'utilisateur est admin (adaptez selon votre structure)
        this.isAdmin = user.role === 'admin' || user.isAdmin || false;
      } catch (e) {
        console.error('Erreur parsing utilisateur', e);
        this.currentUserId = 'guest';
        this.currentUserName = 'Invité';
        this.isAdmin = false;
      }
    } else {
      // Pour la démo, on simule un utilisateur
      this.currentUserId = 'user1';
      this.currentUserName = 'Karim Ben Salah';
      this.isAdmin = false;
    }
    console.log('👤 Utilisateur connecté:', this.currentUserName, 'Admin:', this.isAdmin);
  }

  // ===== NOUVEAU : VÉRIFIER SI L'UTILISATEUR PEUT SUPPRIMER =====
  canDeleteTopic(topic: Topic): boolean {
    return this.isAdmin || (topic.authorId === this.currentUserId);
  }

  // ===== NOUVEAU : OUVRIR LE MODAL DE CONFIRMATION SUPPRESSION =====
  openDeleteConfirmModal(topic: Topic, event: Event) {
    event.stopPropagation(); // Empêcher l'ouverture du détail du sujet
    this.topicToDelete = topic;
    this.showDeleteConfirmModal = true;
  }

  // ===== NOUVEAU : FERMER LE MODAL DE CONFIRMATION =====
  closeDeleteConfirmModal() {
    this.showDeleteConfirmModal = false;
    this.topicToDelete = null;
  }

  // ===== NOUVEAU : SUPPRIMER LE SUJET =====
  async deleteTopic() {
    if (!this.topicToDelete) return;

    // Supprimer le sujet du tableau
    const index = this.topicsData.findIndex(t => t.id === this.topicToDelete!.id);
    if (index !== -1) {
      this.topicsData.splice(index, 1);
      
      // Supprimer aussi toutes les réponses associées
      this.repliesData = this.repliesData.filter(r => r.topicId !== this.topicToDelete!.id);
      
      // Mettre à jour les listes affichées
      this.filterTopics();
      
      // Fermer les modals
      this.closeDeleteConfirmModal();
      if (this.showTopicDetailModal) {
        this.closeTopicDetail();
      }
      
      // Afficher la notification
      await this.showNotification('FORUM.NOTIFICATIONS.TOPIC_DELETED', 'success');
    }
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  // ============ GESTION DES ERREURS D'IMAGES ============
  onImageError(event: any, name: string) {
    console.log(`Image non trouvée pour ${name}, utilisation du fallback`);
    const img = event.target as HTMLImageElement;
    img.src = `https://ui-avatars.com/api/?name=${name}&background=4CAF50&color=fff&size=128`;
  }

  // ============ MÉTHODES POUR OBTENIR LES TRADUCTIONS ============
  getTopicTitle(topicId: number | undefined): string {
    if (!topicId) return '';
    const topic = this.topicsData.find(t => t.id === topicId);
    return topic ? topic.title : '';
  }

  getTopicExcerpt(topicId: number | undefined): string {
    if (!topicId) return '';
    const topic = this.topicsData.find(t => t.id === topicId);
    return topic ? topic.excerpt : '';
  }

  getTopicFullContent(topicId: number | undefined): string {
    if (!topicId) return '';
    const topic = this.topicsData.find(t => t.id === topicId);
    return topic ? topic.fullContent : '';
  }

  getReplyContent(replyId: number): string {
    const reply = this.repliesData.find(r => r.id === replyId);
    return reply ? reply.content : '';
  }

  getCategoryName(category: string | undefined): string {
    if (!category) return 'FORUM.CATEGORIES.ALL';
    
    const categories: { [key: string]: string } = {
      'irrigation': 'FORUM.CATEGORIES.IRRIGATION',
      'diseases': 'FORUM.CATEGORIES.DISEASES'
    };
    return categories[category] || 'FORUM.CATEGORIES.ALL';
  }

  // Navigation
  setActiveRoute(route: string) {
    this.activeRoute = route;
  }

  setActiveRouteFromUrl(url: string) {
    if (url.includes('/dashboard')) {
      this.activeRoute = 'dashboard';
    } else if (url.includes('/irrigation')) {
      this.activeRoute = 'irrigation';
    } else if (url.includes('/diseases')) {
      this.activeRoute = 'maladies';
    } else if (url.includes('/forum')) {
      this.activeRoute = 'forum';
    } else if (url.includes('/history')) {
      this.activeRoute = 'history';
    } else if (url.includes('/rendement')) {
      this.activeRoute = 'rendement';
    }
  }

  // Recherche
  onSearch() {
    this.currentPageNum = 1;
    this.filterTopics();
  }

  // Filtrage des sujets
  filterTopics() {
    if (this.currentCategory === 'all') {
      this.filteredTopics = [...this.topicsData];
    } else {
      this.filteredTopics = this.topicsData.filter(topic => 
        topic.category === this.currentCategory
      );
    }

    if (this.searchTerm.trim() !== '') {
      const searchLower = this.searchTerm.toLowerCase().trim();
      this.filteredTopics = this.filteredTopics.filter(topic => {
        const title = this.translate.instant(topic.title).toLowerCase();
        const excerpt = this.translate.instant(topic.excerpt).toLowerCase();
        return title.includes(searchLower) || excerpt.includes(searchLower);
      });
    }

    this.applySort();
    this.updatePagination();
  }

  changeCategory(category: string) {
    this.currentCategory = category;
    this.currentPageNum = 1;
    this.filterTopics();
  }

  // Tri
  onSortChange() {
    this.applySort();
    this.updatePagination();
  }

  applySort() {
    switch(this.currentSort) {
      case 'recent':
        this.filteredTopics.sort((a, b) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        break;
      case 'popular':
        this.filteredTopics.sort((a, b) => b.views - a.views);
        break;
      case 'unsolved':
        this.filteredTopics = this.filteredTopics.filter(topic => !topic.solved)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        break;
    }
  }

  // Pagination
  updatePagination() {
    this.totalPages = Math.max(1, Math.ceil(this.filteredTopics.length / this.itemsPerPage));
    const startIndex = (this.currentPageNum - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedTopics = this.filteredTopics.slice(startIndex, endIndex);
  }

  previousPage() {
    if (this.currentPageNum > 1) {
      this.currentPageNum--;
      this.updatePagination();
    }
  }

  nextPage() {
    if (this.currentPageNum < this.totalPages) {
      this.currentPageNum++;
      this.updatePagination();
    }
  }

  // Gestion des images
  onImageSelect(event: any) {
    const files = event.target.files;
    if (files) {
      this.selectedImages = Array.from(files);
      this.generateImagePreviews();
    }
  }

  generateImagePreviews() {
    this.imagePreviews = [];
    this.selectedImages.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreviews.push(e.target.result);
      };
      reader.readAsDataURL(file);
    });
  }

  removeImage(index: number) {
    this.selectedImages.splice(index, 1);
    this.imagePreviews.splice(index, 1);
  }

  // Modal nouveau sujet
  openNewTopicModal() {
    this.showTopicModal = true;
    this.selectedImages = [];
    this.imagePreviews = [];
  }

  closeNewTopicModal() {
    this.showTopicModal = false;
    this.resetNewTopic();
  }

  resetNewTopic() {
    this.newTopic = {
      title: '',
      category: '',
      content: ''
    };
    this.selectedImages = [];
    this.imagePreviews = [];
  }

  async createTopic() {
    if (!this.newTopic.title.trim()) {
      await this.showNotification('FORUM.NOTIFICATIONS.TITLE_REQUIRED', 'error');
      return;
    }
    if (!this.newTopic.category) {
      await this.showNotification('FORUM.NOTIFICATIONS.CATEGORY_REQUIRED', 'error');
      return;
    }
    if (!this.newTopic.content.trim()) {
      await this.showNotification('FORUM.NOTIFICATIONS.CONTENT_REQUIRED', 'error');
      return;
    }

    const topicImages: TopicImage[] = [];
    if (this.selectedImages.length > 0) {
      this.selectedImages.forEach((file, index) => {
        const imageUrl = URL.createObjectURL(file);
        topicImages.push({
          id: index + 1,
          url: imageUrl,
          caption: `Image ${index + 1}`
        });
      });
    }

    const newTopicId = this.topicsData.length + 1;
    const newTopic: Topic = {
      id: newTopicId,
      title: this.newTopic.title,
      excerpt: this.newTopic.content.substring(0, 100) + (this.newTopic.content.length > 100 ? '...' : ''),
      fullContent: this.newTopic.content,
      category: this.newTopic.category as 'irrigation' | 'diseases',
      author: this.currentUserName,
      authorId: this.currentUserId,           // NOUVEAU : Lier l'utilisateur au sujet
      replies: 0,
      views: 0,
      solved: false,
      date: new Date().toISOString().split('T')[0],
      images: topicImages.length > 0 ? topicImages : undefined
    };

    this.topicsData.unshift(newTopic);
    this.resetNewTopic();
    this.closeNewTopicModal();

    this.currentCategory = 'all';
    this.searchTerm = '';
    this.currentPageNum = 1;
    this.filterTopics();

    await this.showNotification('FORUM.NOTIFICATIONS.TOPIC_CREATED', 'success');
  }

  // Modal détail sujet
  openTopicDetail(topic: Topic) {
    this.selectedTopic = { ...topic };
    this.topicReplies = this.repliesData.filter(reply => reply.topicId === topic.id);
    this.newReplyContent = '';
    this.showTopicDetailModal = true;
    
    const topicIndex = this.topicsData.findIndex(t => t.id === topic.id);
    if (topicIndex !== -1) {
      this.topicsData[topicIndex].views++;
      this.filterTopics();
    }
  }

  closeTopicDetail() {
    this.showTopicDetailModal = false;
    this.selectedTopic = null;
    this.topicReplies = [];
    this.newReplyContent = '';
    this.closeImageModal();
  }

  async addReply() {
    if (!this.selectedTopic || !this.newReplyContent.trim()) {
      await this.showNotification('FORUM.NOTIFICATIONS.REPLY_REQUIRED', 'error');
      return;
    }

    const newReply: Reply = {
      id: this.repliesData.length + 1,
      topicId: this.selectedTopic.id,
      author: this.currentUserName,
      content: this.newReplyContent,
      date: new Date().toISOString().split('T')[0],
      helpfulCount: 0
    };

    this.repliesData.push(newReply);
    this.topicReplies.push(newReply);
    
    const topicIndex = this.topicsData.findIndex(t => t.id === this.selectedTopic!.id);
    if (topicIndex !== -1) {
      this.topicsData[topicIndex].replies++;
    }
    
    this.newReplyContent = '';
    this.filterTopics();
    
    await this.showNotification('FORUM.NOTIFICATIONS.REPLY_ADDED', 'success');
  }

  markHelpful(replyId: number) {
    const replyIndex = this.repliesData.findIndex(r => r.id === replyId);
    if (replyIndex !== -1) {
      this.repliesData[replyIndex].helpfulCount++;
      
      const displayedReplyIndex = this.topicReplies.findIndex(r => r.id === replyId);
      if (displayedReplyIndex !== -1) {
        this.topicReplies[displayedReplyIndex].helpfulCount++;
      }
      
      this.showNotification('FORUM.NOTIFICATIONS.FEEDBACK_THANKS', 'info');
    }
  }

  // Gestion des images agrandies
  openImageModal(imageUrl: string, caption?: string) {
    this.selectedImageUrl = imageUrl;
    this.selectedImageCaption = caption || null;
  }

  closeImageModal() {
    this.selectedImageUrl = null;
    this.selectedImageCaption = null;
  }

  // Utilitaires
  async showNotification(key: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    const message = this.translate.instant(key);
    
    const toast = await this.toastController.create({
      message: message,
      duration: 3000,
      position: 'top',
      color: type === 'success' ? 'success' : 
             type === 'error' ? 'danger' : 
             type === 'warning' ? 'warning' : 'primary'
    });
    await toast.present();
  }

  logout() {
    this.showNotification('FORUM.NOTIFICATIONS.LOGOUT', 'info');
    setTimeout(() => {
      localStorage.removeItem('isAuthenticated');
      this.router.navigate(['/login']);
    }, 1500);
  }
}