import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';
import { AuthService } from '../../services/auth.service'; // ← Ajout de l'import AuthService

interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  status: 'actif' | 'inactif';
  parcelles?: number;
  date?: Date;
}

interface Disease {
  id: number;
  name: string;
  plants: string[];
  severity: 'Faible' | 'Moyenne' | 'Haute';
  symptoms: string[];
  treatment: string;
  prevention?: string;
}

interface Topic {
  id: number;
  title: string;
  author: string;
  date: Date;
  replies: number;
  reports?: number;
}

@Component({
  selector: 'app-admin',
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
  standalone: false
})
export class AdminPage implements OnInit {
  // Langue
  currentLang: string = 'fr';
  
  // Onglet actif
  activeTab: string = 'dashboard';
  
  // Statistiques
  stats = {
    totalUsers: 0,
    newUsers: 0,
    totalParcelles: 0,
    totalArea: 0,
    totalTopics: 0,
    pendingTopics: 0,
    totalDiseases: 0,
    diseaseDetections: 0
  };
  
  // Données
  users: User[] = [];
  filteredUsers: User[] = [];
  diseases: Disease[] = [];
  filteredDiseases: Disease[] = [];
  recentUsers: User[] = [];
  reportedTopics: Topic[] = [];
  recentTopics: Topic[] = [];
  
  // Recherche
  userSearchTerm: string = '';
  diseaseSearchTerm: string = '';
  
  // Modals
  showUserModal: boolean = false;
  showDiseaseModal: boolean = false;
  showDeleteModal: boolean = false;
  
  // Formulaires
  userForm: Partial<User> = {};
  diseaseForm: Partial<Disease> = {
    plants: [],
    symptoms: []
  };
  
  editingUser: User | null = null;
  editingDisease: Disease | null = null;
  
  // Suppression
  deleteItemType: 'user' | 'disease' | 'topic' = 'user';
  deleteItemId: number | null = null;
  deleteItemName: string = '';

  constructor(
    private router: Router,
    private translationService: TranslationService,
    private authService: AuthService, // ← Injection du AuthService
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.loadData();
    this.calculateStats();
  }

  // ===== GESTION LANGUE =====
  changeLanguage(lang: string) {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  // ===== DÉCONNEXION CORRIGÉE =====
  logout() {
    console.log('🔐 Déconnexion admin');
    // Utiliser la méthode logout du service d'authentification
    this.authService.logout(); // Redirige déjà vers /accueil
  }

  // ===== VÉRIFICATION ADMIN =====
  ionViewWillEnter() {
    // Vérifier que l'utilisateur est bien admin avant d'afficher la page
    const user = this.authService.getCurrentUser();
    if (!user || user.role !== 'admin') {
      console.log('❌ Accès non autorisé - redirection');
      this.router.navigate(['/accueil']);
    }
  }

  // ===== NAVIGATION =====
  setActiveTab(tab: string) {
    this.activeTab = tab;
    // Optionnel: mettre à jour l'URL
    // this.router.navigate([], { queryParams: { tab } });
  }

  // ===== CHARGEMENT DES DONNÉES =====
  loadData() {
    // Utilisateurs
    this.users = [
      { id: 1, name: 'Admin Demo', email: 'admin@demo.com', role: 'admin', status: 'actif', parcelles: 1, date: new Date('2026-02-20') },
      { id: 2, name: 'Karim Ben Salah', email: 'karim@email.com', role: 'user', status: 'actif', parcelles: 3, date: new Date('2026-02-18') },
      { id: 3, name: 'Fatma Trabelsi', email: 'fatma@email.com', role: 'user', status: 'actif', parcelles: 2, date: new Date('2026-02-15') },
      { id: 4, name: 'Mohamed Ali', email: 'mohamed@email.com', role: 'user', status: 'inactif', parcelles: 1, date: new Date('2026-02-10') },
      { id: 5, name: 'Leila Mabrouk', email: 'leila@email.com', role: 'user', status: 'actif', parcelles: 4, date: new Date('2026-02-05') }
    ];
    
    // Derniers inscrits
    this.recentUsers = [...this.users]
      .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0))
      .slice(0, 3);
    
    // Maladies
    this.diseases = [
      {
        id: 1,
        name: 'Mildiou',
        plants: ['Tomate', 'Pomme de terre'],
        severity: 'Haute',
        symptoms: ['Taches huileuses', 'Moisissure blanche', 'Dessèchement'],
        treatment: 'Bouillie bordelaise 20g/L tous les 10-15 jours',
        prevention: 'Éviter l\'humidité, rotation des cultures'
      },
      {
        id: 2,
        name: 'Oïdium',
        plants: ['Tomate', 'Blé'],
        severity: 'Moyenne',
        symptoms: ['Poudre blanche', 'Déformation des feuilles'],
        treatment: 'Soufre en poudre ou bicarbonate de soude',
        prevention: 'Bonne aération, éviter excès d\'azote'
      },
      {
        id: 3,
        name: 'Rouille brune',
        plants: ['Blé'],
        severity: 'Moyenne',
        symptoms: ['Pustules brunes', 'Poudre orange'],
        treatment: 'Fongicides triazoles',
        prevention: 'Semis adaptés, rotation'
      }
    ];
    
    // Sujets forum
    this.reportedTopics = [
      {
        id: 1,
        title: 'Problème avec mon système d\'irrigation',
        author: 'Karim',
        date: new Date('2026-02-24'),
        replies: 3,
        reports: 2
      },
      {
        id: 2,
        title: 'Est-ce que quelqu\'un a déjà testé ce produit?',
        author: 'Anonyme',
        date: new Date('2026-02-23'),
        replies: 1,
        reports: 1
      }
    ];
    
    this.recentTopics = [
      {
        id: 3,
        title: 'Conseils pour mildiou sur tomates',
        author: 'Fatma',
        date: new Date('2026-02-25'),
        replies: 5
      },
      {
        id: 4,
        title: 'Rendement blé 2026',
        author: 'Mohamed',
        date: new Date('2026-02-24'),
        replies: 2
      }
    ];
    
    this.filteredUsers = [...this.users];
    this.filteredDiseases = [...this.diseases];
  }

  calculateStats() {
    this.stats = {
      totalUsers: this.users.length,
      newUsers: this.users.filter(u => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return u.date && u.date >= thirtyDaysAgo;
      }).length,
      totalParcelles: this.users.reduce((sum, u) => sum + (u.parcelles || 0), 0),
      totalArea: 45, // À calculer depuis les vraies données
      totalTopics: 234,
      pendingTopics: 12,
      totalDiseases: this.diseases.length,
      diseaseDetections: 156
    };
  }

  // ===== FILTRES =====
  filterUsers() {
    if (!this.userSearchTerm.trim()) {
      this.filteredUsers = [...this.users];
    } else {
      const term = this.userSearchTerm.toLowerCase().trim();
      this.filteredUsers = this.users.filter(u => 
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    }
  }

  filterDiseases() {
    if (!this.diseaseSearchTerm.trim()) {
      this.filteredDiseases = [...this.diseases];
    } else {
      const term = this.diseaseSearchTerm.toLowerCase().trim();
      this.filteredDiseases = this.diseases.filter(d => 
        d.name.toLowerCase().includes(term) ||
        d.plants.some(p => p.toLowerCase().includes(term))
      );
    }
  }

  // ===== GESTION UTILISATEURS =====
  openUserModal(user?: User) {
    if (user) {
      this.editingUser = user;
      this.userForm = { ...user };
    } else {
      this.editingUser = null;
      this.userForm = {
        name: '',
        email: '',
        role: 'user',
        status: 'actif'
      };
    }
    this.showUserModal = true;
  }

  closeUserModal() {
    this.showUserModal = false;
    this.editingUser = null;
    this.userForm = {};
  }

  saveUser() {
    if (this.editingUser) {
      // Modification
      const index = this.users.findIndex(u => u.id === this.editingUser!.id);
      if (index !== -1) {
        this.users[index] = { ...this.users[index], ...this.userForm };
      }
    } else {
      // Nouvel utilisateur
      const newUser: User = {
        id: Date.now(),
        name: this.userForm.name || '',
        email: this.userForm.email || '',
        role: (this.userForm.role as 'admin' | 'user') || 'user',
        status: (this.userForm.status as 'actif' | 'inactif') || 'actif',
        parcelles: 0,
        date: new Date()
      };
      this.users.push(newUser);
    }
    
    this.filterUsers();
    this.calculateStats();
    this.closeUserModal();
    this.showNotification('Utilisateur sauvegardé');
  }

  toggleUserStatus(user: User) {
    user.status = user.status === 'actif' ? 'inactif' : 'actif';
    this.filterUsers();
    this.showNotification(`Utilisateur ${user.status === 'actif' ? 'activé' : 'suspendu'}`);
  }

  // ===== GESTION MALADIES =====
  openDiseaseModal(disease?: Disease) {
    if (disease) {
      this.editingDisease = disease;
      this.diseaseForm = { 
        ...disease,
        symptoms: [...disease.symptoms],
        plants: [...disease.plants]
      };
    } else {
      this.editingDisease = null;
      this.diseaseForm = {
        name: '',
        plants: [],
        severity: 'Moyenne',
        symptoms: [],
        treatment: '',
        prevention: ''
      };
    }
    this.showDiseaseModal = true;
  }

  closeDiseaseModal() {
    this.showDiseaseModal = false;
    this.editingDisease = null;
    this.diseaseForm = { plants: [], symptoms: [] };
  }

  saveDisease() {
    // Traitement des symptômes (texte -> tableau)
    const symptomsText = this.diseaseForm.symptoms as any;
    const symptoms = typeof symptomsText === 'string' 
      ? symptomsText.split('\n').filter((s: string) => s.trim()) 
      : symptomsText;
    
    if (this.editingDisease) {
      // Modification
      const index = this.diseases.findIndex(d => d.id === this.editingDisease!.id);
      if (index !== -1) {
        this.diseases[index] = {
          ...this.diseases[index],
          ...this.diseaseForm,
          symptoms
        };
      }
    } else {
      // Nouvelle maladie
      const newDisease: Disease = {
        id: Date.now(),
        name: this.diseaseForm.name || '',
        plants: this.diseaseForm.plants as string[] || [],
        severity: (this.diseaseForm.severity as 'Faible' | 'Moyenne' | 'Haute') || 'Moyenne',
        symptoms: symptoms,
        treatment: this.diseaseForm.treatment || '',
        prevention: this.diseaseForm.prevention || ''
      };
      this.diseases.push(newDisease);
    }
    
    this.filterDiseases();
    this.calculateStats();
    this.closeDiseaseModal();
    this.showNotification('Maladie sauvegardée');
  }

  // ===== SUPPRESSION =====
  confirmDeleteUser(user: User) {
    this.deleteItemType = 'user';
    this.deleteItemId = user.id;
    this.deleteItemName = user.name;
    this.showDeleteModal = true;
  }

  confirmDeleteDisease(disease: Disease) {
    this.deleteItemType = 'disease';
    this.deleteItemId = disease.id;
    this.deleteItemName = disease.name;
    this.showDeleteModal = true;
  }

  confirmDelete() {
    if (this.deleteItemType === 'user' && this.deleteItemId) {
      this.users = this.users.filter(u => u.id !== this.deleteItemId);
      this.filterUsers();
    } else if (this.deleteItemType === 'disease' && this.deleteItemId) {
      this.diseases = this.diseases.filter(d => d.id !== this.deleteItemId);
      this.filterDiseases();
    } else if (this.deleteItemType === 'topic' && this.deleteItemId) {
      this.reportedTopics = this.reportedTopics.filter(t => t.id !== this.deleteItemId);
    }
    
    this.calculateStats();
    this.showDeleteModal = false;
    this.showNotification('Élément supprimé');
  }

  // ===== MODÉRATION FORUM =====
  approveTopic(topic: Topic) {
    this.reportedTopics = this.reportedTopics.filter(t => t.id !== topic.id);
    this.showNotification('Sujet approuvé');
  }

  deleteTopic(topic: Topic) {
    this.deleteItemType = 'topic';
    this.deleteItemId = topic.id;
    this.deleteItemName = topic.title;
    this.showDeleteModal = true;
  }

  viewTopic(topic: Topic) {
    console.log('Voir sujet:', topic);
    // Ouvrir le sujet dans le forum
    this.router.navigate(['/forum', topic.id]);
  }

  // ===== NOTIFICATIONS =====
  showNotification(message: string) {
    // Idéalement, utilisez un toast controller
    console.log('Notification:', message);
    // Pour l'instant, on utilise alert mais à remplacer par un vrai toast
    alert(message);
  }
}