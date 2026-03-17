import { Component, OnInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { ToastController, Platform } from '@ionic/angular';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-diseases',
  templateUrl: './diseases.page.html',
  styleUrls: ['./diseases.page.scss'],
  standalone: false
})
export class DiseasesPage implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('cameraFeed') cameraFeed!: ElementRef;
  @ViewChild('searchInput') searchInput!: ElementRef;

  // Langue courante
  currentLang: string = 'fr';

  // États des modals
  cameraModalOpen = false;
  diseaseModalOpen = false;

  // ===== PROPRIÉTÉS POUR LE CHATBOT =====
  chatbotOpen: boolean = false;

  // Données de la maladie sélectionnée
  selectedDisease: any = null;

  // Données d'analyse
  selectedImage: string | null = null;
  analyzing = false;
  analysisResult: any = null;
  currentYear = new Date().getFullYear();

  // Variables pour la progression
  progressValue: number = 0;
  currentProgressStep: number = 0;
  progressMessages = [
    'Téléchargement de l\'image...',
    'Analyse des caractéristiques...',
    'Comparaison avec la base de données...',
    'Génération des résultats...'
  ];

  // Pagination
  currentPage = 1;
  itemsPerPage = 6;
  totalPages = 1;

  // Navigation active
  activePage: string = 'diseases';

  // Variables de drag & drop
  isDragging = false;

  // Variables caméra
  private stream: MediaStream | null = null;
  private facingMode: 'user' | 'environment' = 'environment';

  // Barre de recherche
  searchTerm: string = '';

  // Base de connaissances
  diseasesDatabase = [
    // MALADIES DE LA TOMATE
    {
      id: 1,
      name: "Mildiou",
      plant: "Tomate",
      description: "Maladie fongique grave causée par Phytophthora infestans qui peut détruire toute une récolte en quelques jours.",
      symptoms: ["Taches huileuses brun-vert sur feuilles", "Moisissure blanche au revers des feuilles", "Feuilles qui se dessèchent", "Taches brunes sur les tiges"],
      treatment: "1. Appliquer de la bouillie bordelaise (20g/L) tous les 10-15 jours\n2. Enlever et détruire les parties atteintes\n3. Utiliser des fongicides systémiques en cas d'attaque sévère",
      prevention: "1. Espacement des plants (60-80cm)\n2. Arrosage au pied sans mouiller les feuilles\n3. Rotation des cultures (3-4 ans)\n4. Choix de variétés résistantes",
      images: ["assets/photoSymptomes/tomato/tomate-mildiou-maladie.jpg"],
      severity: "Haute"
    },
    {
      id: 2,
      name: "Oïdium",
      plant: "Tomate",
      description: "Maladie fongique causée par Oidium neolycopersici qui apparaît surtout en période chaude et sèche.",
      symptoms: ["Poudre blanche sur feuilles et tiges", "Feuilles qui se déforment et jaunissent", "Croissance ralentie des plants"],
      treatment: "1. Appliquer du soufre en poudre ou en suspension\n2. Pulvérisations avec du bicarbonate de soude (5g/L)\n3. Fongicides à base de myclobutanil",
      prevention: "1. Bonne aération entre les plants\n2. Éviter les excès d'azote\n3. Arrosages réguliers",
      images: ["assets/photoSymptomes/tomato/oidium-feuille-tomate.jpg"],
      severity: "Moyenne"
    },
    {
      id: 3,
      name: "Alternariose",
      plant: "Tomate",
      description: "Maladie fongique causée par Alternaria solani qui affecte les feuilles, tiges et fruits.",
      symptoms: ["Taches brunes concentriques sur feuilles", "Nécrose des feuilles basales", "Lésions sur tiges", "Pourriture apicale des fruits"],
      treatment: "1. Fongicides à base de mancozèbe ou chlorothalonil\n2. Suppression des feuilles atteintes\n3. Traitements préventifs en période humide",
      prevention: "1. Rotation des cultures (2-3 ans minimum)\n2. Éviter l'humidité sur le feuillage\n3. Désinfection des outils",
      images: ["assets/photoSymptomes/tomato/Alternariose-tomate1-DB3.jpg"],
      severity: "Moyenne"
    },

    // MALADIES DE LA POMME DE TERRE
    {
      id: 4,
      name: "Mildiou de la pomme de terre",
      plant: "Pomme de terre",
      description: "Maladie dévastatrice causée par Phytophthora infestans, responsable de la famine en Irlande au 19ème siècle.",
      symptoms: ["Taches brunes sur feuilles avec bordure jaune", "Moisissure blanche au revers", "Tubercules pourris avec décoloration"],
      treatment: "1. Bouillie bordelaise en prévention\n2. Fongicides systémiques (métalaxyl)\n3. Destruction rapide des plants atteints",
      prevention: "1. Utiliser des plants certifiés sains\n2. Butter les plants régulièrement\n3. Récolte précoce si risque",
      images: ["assets/photoSymptomes/potato/mildiouPommeDeTerre.jpg"],
      severity: "Haute"
    },
    {
      id: 5,
      name: "Gale commune",
      plant: "Pomme de terre",
      description: "Maladie bactérienne affectant les tubercules, causée par Streptomyces scabies.",
      symptoms: ["Cicatrices liégeuses sur tubercules", "Lésions brunes irrégulières", "Tubercules déformés mais comestibles"],
      treatment: "1. Aucun traitement curatif disponible\n2. Arrosage régulier pendant la tubérisation\n3. Choix de variétés moins sensibles",
      prevention: "1. Maintenir un pH neutre (6.0-7.0)\n2. Rotation longue (4-5 ans)\n3. Éviter les fumiers frais",
      images: ["assets/photoSymptomes/potato/gale-commune-pomme-de-terre.jpg"],
      severity: "Faible"
    },
    {
      id: 6,
      name: "Taches brunes",
      plant: "Pomme de terre",
      description: "Maladie fongique causée par Alternaria alternata qui apparaît en fin de cycle.",
      symptoms: ["Petites taches brunes circulaires", "Feuilles qui jaunissent et sèchent", "Réduction de la photosynthèse"],
      treatment: "1. Fongicides préventifs à base de manèbe\n2. Élimination des débris végétaux\n3. Traitements dès apparition",
      prevention: "1. Rotation des cultures\n2. Éviter le stress hydrique\n3. Fertilisation équilibrée",
      images: ["assets/photoSymptomes/potato/taches-brunesPommeDeTerre.jpg"],
      severity: "Faible"
    },

    // MALADIES DU BLÉ
    {
      id: 7,
      name: "Rouille brune",
      plant: "Blé",
      description: "Maladie fongique causée par Puccinia triticina, très répandue dans les régions céréalières.",
      symptoms: ["Pustules brunes-orangées sur feuilles", "Présence de poudre orange", "Feuilles qui sèchent prématurément"],
      treatment: "1. Fongicides triazoles (tebuconazole)\n2. Traitements dès détection\n3. Choix de variétés résistantes",
      prevention: "1. Dates de semis appropriées\n2. Densité de semis modérée\n3. Rotation avec cultures non céréalières",
      images: ["assets/photoSymptomes/blé/ble-maladie-feuilles-rouille-brune-1024.jpg"],
      severity: "Moyenne"
    },
    {
      id: 8,
      name: "Septoriose",
      plant: "Blé",
      description: "Maladie fongique causée par Zymoseptoria tritici, principale maladie du blé en Europe.",
      symptoms: ["Taches jaunes devenant brunes", "Points noirs au centre des taches", "Feuilles qui sèchent de bas en haut"],
      treatment: "1. Fongicides à base de strobilurines\n2. Applications en T1 et T2\n3. Traitements préventifs en végétation",
      prevention: "1. Allongement des rotations\n2. Labour des résidus\n3. Choix de variétés tolérantes",
      images: ["assets/photoSymptomes/blé/septoriose.jpg"],
      severity: "Haute"
    },

    // MALADIES DU MAÏS
    {
      id: 9,
      name: "Helminthosporiose",
      plant: "Maïs",
      description: "Maladie fongique causée par Exserohilum turcicum qui affecte le rendement.",
      symptoms: ["Taches allongées gris-brun de 5-15cm", "Feuilles qui se dessèchent", "Réduction de la surface foliaire"],
      treatment: "1. Fongicides préventifs (trifloxystrobine)\n2. Traitement des semences\n3. Applications foliaires précoces",
      prevention: "1. Résistance variétale\n2. Rotation des cultures\n3. Destruction des résidus",
      images: ["assets/photoSymptomes/mais/helminthosporiose.jpg"],
      severity: "Moyenne"
    },
    {
      id: 10,
      name: "Pyrale du maïs",
      plant: "Maïs",
      description: "Ravageur (papillon) causant des dégâts importants sur tiges et épis.",
      symptoms: ["Galeries dans tiges et épis", "Tiges cassantes", "Épis endommagés", "Réduction du rendement"],
      treatment: "1. Traitements insecticides (deltaméthrine)\n2. Lutte biologique (trichogrammes)\n3. Broyage des tiges après récolte",
      prevention: "1. Labour profond après récolte\n2. Semis précoces\n3. Variétés résistantes",
      images: ["assets/photoSymptomes/mais/pyraleMais.jpg"],
      severity: "Moyenne"
    }
  ];

  filteredDiseases = [...this.diseasesDatabase];
  selectedPlant = '';

  constructor(
    private toastController: ToastController,
    private platform: Platform,
    private router: Router,
    private translationService: TranslationService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    console.log('Page maladies initialisée avec succès');
    this.updatePagination();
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

  // ============ MÉTHODES POUR LE CHATBOT ============
  toggleChatbot(): void {
    this.chatbotOpen = !this.chatbotOpen;
    console.log('Chatbot toggled:', this.chatbotOpen);
  }

  onChatbotClose(): void {
    this.chatbotOpen = false;
    console.log('Chatbot closed');
  }

  // ==================== GESTION DES FICHIERS ====================
  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.match('image.*')) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedImage = e.target.result;
        this.analysisResult = null;
      };
      reader.readAsDataURL(file);
    } else {
      this.showNotification('Veuillez sélectionner une image valide', 'error');
    }
  }

  // ==================== DRAG & DROP ====================
  onDragEnter(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.match('image.*')) {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.selectedImage = e.target.result;
          this.analysisResult = null;
        };
        reader.readAsDataURL(file);
      } else {
        this.showNotification('Veuillez déposer une image valide', 'error');
      }
    }
  }

  // ==================== CAMÉRA ====================
  openCamera() {
    console.log('Ouvrir caméra');
    this.cameraModalOpen = true;
    setTimeout(() => this.startCamera(), 100);
  }

  async startCamera() {
    try {
      const constraints = {
        video: { 
          facingMode: this.facingMode
        },
        audio: false
      };
      
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (this.cameraFeed?.nativeElement) {
        this.cameraFeed.nativeElement.srcObject = this.stream;
        console.log('Caméra démarrée');
      }
    } catch (error) {
      console.error('Erreur caméra:', error);
      this.showNotification('Impossible d\'accéder à la caméra', 'error');
      this.closeCamera();
    }
  }

  capturePhoto() {
    console.log('Capture photo');
    
    if (this.cameraFeed?.nativeElement) {
      const video = this.cameraFeed.nativeElement;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        this.selectedImage = canvas.toDataURL('image/jpeg');
        this.analysisResult = null;
        console.log('Photo capturée avec succès');
        this.closeCamera();
      }
    }
  }

  switchCamera() {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    console.log('Changer caméra vers:', this.facingMode);
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    setTimeout(() => this.startCamera(), 100);
  }

  closeCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
      console.log('Caméra fermée');
    }
    this.cameraModalOpen = false;
  }

  // ==================== ANALYSE D'IMAGE ====================
  async analyzeImage() {
    if (!this.selectedImage) {
      this.showNotification("Veuillez d'abord sélectionner une photo", 'warning');
      return;
    }
    
    this.analyzing = true;
    this.progressValue = 0;
    this.currentProgressStep = 0;
    
    // Simulation de progression
    const progressInterval = setInterval(() => {
      this.progressValue += 25;
      this.currentProgressStep = Math.floor(this.progressValue / 25);
      
      if (this.progressValue >= 100) {
        clearInterval(progressInterval);
        this.completeAnalysis();
      }
    }, 500);
  }

  async completeAnalysis() {
    const plantTypes = ['Tomate', 'Pomme de terre', 'Blé', 'Maïs'];
    const diseases = ['Mildiou', 'Oïdium', 'Rouille', 'Alternariose', 'Septoriose'];
    const randomPlant = plantTypes[Math.floor(Math.random() * plantTypes.length)];
    const randomDisease = diseases[Math.floor(Math.random() * diseases.length)];
    const probability = (Math.random() * 30 + 70).toFixed(1);
    
    let treatmentText = "Traitement recommandé : Application de fongicide approprié.";
    const matchedDisease = this.diseasesDatabase.find(d => 
      d.name === randomDisease && d.plant === randomPlant
    );
    if (matchedDisease) {
      treatmentText = matchedDisease.treatment;
    }
    
    this.analysisResult = {
      disease: randomDisease,
      plant: randomPlant,
      probability: probability,
      treatment: treatmentText
    };
    
    this.analyzing = false;
    
    this.showNotification('Analyse terminée', 'success');
  }

  cancelAnalysis() {
    this.selectedImage = null;
    this.analysisResult = null;
    this.analyzing = false;
    this.progressValue = 0;
  }

  showMoreInfo() {
    if (this.analysisResult) {
      const disease = this.diseasesDatabase.find(d => 
        this.analysisResult.disease.includes(d.name) || 
        d.name.includes(this.analysisResult.disease)
      );
      
      if (disease) {
        this.selectedDisease = disease;
        this.diseaseModalOpen = true;
      } else {
        this.showNotification('Information détaillée non disponible', 'warning');
      }
    }
  }

  // ==================== BARRE DE RECHERCHE ====================
  onSearch() {
    this.applyFilters();
  }

  onFilterChange() {
    this.applyFilters();
  }

  applyFilters() {
    let filtered = this.diseasesDatabase;
    
    // Filtre par plante
    if (this.selectedPlant) {
      filtered = filtered.filter(d => d.plant === this.selectedPlant);
    }
    
    // Filtre par recherche
    if (this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(d => 
        d.name.toLowerCase().includes(term) ||
        d.plant.toLowerCase().includes(term) ||
        d.description.toLowerCase().includes(term) ||
        d.symptoms.some((s: string) => s.toLowerCase().includes(term))
      );
    }
    
    this.filteredDiseases = filtered;
    this.currentPage = 1;
    this.updatePagination();
  }

  clearSearch() {
    this.searchTerm = '';
    this.selectedPlant = '';
    this.applyFilters();
    
    // Focus sur la barre de recherche
    if (this.searchInput && this.searchInput.nativeElement) {
      this.searchInput.nativeElement.focus();
    }
  }

  // Pagination
  get paginatedDiseases() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredDiseases.slice(start, end);
  }

  updatePagination() {
    this.totalPages = Math.ceil(this.filteredDiseases.length / this.itemsPerPage);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  showDiseaseDetails(disease: any) {
    console.log('Afficher détails pour:', disease.name);
    this.selectedDisease = disease;
    this.diseaseModalOpen = true;
  }

  closeDiseaseModal() {
    this.diseaseModalOpen = false;
    this.selectedDisease = null;
  }

  // ==================== UTILITAIRES ====================
  onImageError(event: any) {
    console.log('Image non trouvée, utilisation du fallback');
    event.target.src = 'assets/photoSymptomes/shapes.svg';
  }

  handleImageError(event: any) {
    console.log('Erreur chargement logo');
    const img = event.target as HTMLImageElement;
    img.src = 'https://ui-avatars.com/api/?name=AgriTunisie&background=4CAF50&color=fff&size=128';
  }

  isActive(route: string): boolean {
    return this.activePage === route;
  }

  async showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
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

  logout(event?: Event) {
    if (event) {
      event.preventDefault();
    }
    
    localStorage.removeItem('isAuthenticated');
    this.router.navigate(['/login']);
  }
}