import { Component, OnInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

interface HistoryItem {
  id: number;
  date: string;
  type: 'irrigation' | 'maladie' | 'rendement' | 'alerte';
  operationKey: string;
  details: any;
  detailsKey: string;
  status: 'success' | 'warning' | 'error' | 'info';
}

@Component({
  selector: 'app-history',
  templateUrl: './history.page.html',
  styleUrls: ['./history.page.scss'],
  standalone: false
})
export class HistoryPage implements OnInit {
  @ViewChild('chatbotBody') chatbotBody!: ElementRef;

  // Langue courante
  currentLang: string = 'fr';

  // Données historiques - VIDE PAR DÉFAUT
  historyData: HistoryItem[] = [];

  // Variables de filtrage et pagination
  filteredData: HistoryItem[] = [];
  paginatedData: HistoryItem[] = [];
  selectedType: string = 'all';
  selectedDate: string = 'all';
  currentPage: number = 1;
  rowsPerPage: number = 10;
  totalPages: number = 0;
  currentYear: number = new Date().getFullYear();
  activeRoute: string = 'history';

  // ===== PROPRIÉTÉS POUR LE CHATBOT =====
  chatbotOpen: boolean = false;

  // Variables pour la recherche
  searchQuery: string = '';
  searchInProgress: boolean = false;

  // Variables pour le tri
  sortColumn: string = 'date';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Variables pour la modale
  detailsModalOpen: boolean = false;
  selectedItem: HistoryItem | null = null;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private storage: Storage,
    private translationService: TranslationService,
    private translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
    
    // Suivre les changements de route
    this.router.events.subscribe(() => {
      this.setActiveRouteFromUrl(this.router.url);
    });
  }

  ngOnInit() {
    // Initialisation avec données vides
    this.filteredData = [...this.historyData];
    this.sortData(this.sortColumn, this.sortDirection);
    this.updatePagination();
    this.renderTable();
    this.setActiveRouteFromUrl(this.router.url);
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

  // ============ MÉTHODES POUR LE CHATBOT ============
  toggleChatbot(): void {
    this.chatbotOpen = !this.chatbotOpen;
    console.log('Chatbot toggled:', this.chatbotOpen);
  }

  onChatbotClose(): void {
    this.chatbotOpen = false;
    console.log('Chatbot closed');
  }

  // ============ GESTION DE LA NAVIGATION ============
  setActiveRouteFromUrl(url: string) {
    if (url.includes('/dashboard')) {
      this.activeRoute = 'dashboard';
    } else if (url.includes('/irrigation')) {
      this.activeRoute = 'irrigation';
    } else if (url.includes('/diseases')) {
      this.activeRoute = 'maladies';
    } else if (url.includes('/history')) {
      this.activeRoute = 'history';
    } else if (url.includes('/rendement')) {
      this.activeRoute = 'rendement';
    } else if (url.includes('/forum')) {
      this.activeRoute = 'forum';
    }
  }

  renderTable() {
    const start = (this.currentPage - 1) * this.rowsPerPage;
    const end = start + this.rowsPerPage;
    this.paginatedData = this.filteredData.slice(start, end);
  }

  updatePagination() {
    this.totalPages = Math.ceil(this.filteredData.length / this.rowsPerPage);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    }
  }

  getTypeText(type: string): string {
    const typeMap: { [key: string]: string } = {
      'irrigation': 'HISTORY.TYPES.IRRIGATION',
      'maladie': 'HISTORY.TYPES.DISEASE',
      'rendement': 'HISTORY.TYPES.YIELD',
      'alerte': 'HISTORY.TYPES.ALERT'
    };
    return typeMap[type] || type;
  }

  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'success': 'HISTORY.STATUS.SUCCESS',
      'warning': 'HISTORY.STATUS.WARNING',
      'error': 'HISTORY.STATUS.ERROR',
      'info': 'HISTORY.STATUS.INFO'
    };
    return statusMap[status] || status;
  }

  formatDetails(item: HistoryItem): string {
    // Cette méthode sera utilisée quand les données arriveront
    return this.translate.instant(item.detailsKey, item.details);
  }

  performSearch() {
    this.searchInProgress = true;
    
    if (!this.searchQuery.trim()) {
      this.applyFilters();
      this.searchInProgress = false;
      return;
    }
    
    const query = this.searchQuery.toLowerCase().trim();
    
    let tempData = this.historyData.filter(item => {
      if (this.selectedType !== 'all' && item.type !== this.selectedType) {
        return false;
      }
      
      if (this.selectedDate !== 'all') {
        const itemDate = new Date(item.date);
        const now = new Date();
        
        if (this.selectedDate === 'today') {
          return itemDate.toDateString() === now.toDateString();
        } else if (this.selectedDate === 'week') {
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          weekStart.setHours(0, 0, 0, 0);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          weekEnd.setHours(23, 59, 59, 999);
          return itemDate >= weekStart && itemDate <= weekEnd;
        } else if (this.selectedDate === 'month') {
          return itemDate.getMonth() === now.getMonth() && 
                 itemDate.getFullYear() === now.getFullYear();
        }
      }
      
      return true;
    });
    
    this.filteredData = tempData.filter(item => {
      const searchFields = [
        this.translate.instant(item.operationKey).toLowerCase(),
        this.translate.instant(this.getTypeText(item.type)).toLowerCase(),
        this.translate.instant(this.getStatusText(item.status)).toLowerCase(),
        item.date.toLowerCase()
      ];
      
      return searchFields.some(field => field.includes(query));
    });
    
    this.sortData(this.sortColumn, this.sortDirection);
    
    this.currentPage = 1;
    this.updatePagination();
    this.renderTable();
    
    setTimeout(() => {
      this.searchInProgress = false;
    }, 300);
  }

  clearSearch() {
    this.searchQuery = '';
    this.searchInProgress = false;
    this.applyFilters();
  }

  applyFilters() {
    this.filteredData = this.historyData.filter(item => {
      if (this.selectedType !== 'all' && item.type !== this.selectedType) {
        return false;
      }
      
      if (this.selectedDate !== 'all') {
        const itemDate = new Date(item.date);
        const now = new Date();
        
        if (this.selectedDate === 'today') {
          return itemDate.toDateString() === now.toDateString();
        } else if (this.selectedDate === 'week') {
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          weekStart.setHours(0, 0, 0, 0);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          weekEnd.setHours(23, 59, 59, 999);
          return itemDate >= weekStart && itemDate <= weekEnd;
        } else if (this.selectedDate === 'month') {
          return itemDate.getMonth() === now.getMonth() && 
                 itemDate.getFullYear() === now.getFullYear();
        }
      }
      
      return true;
    });
    
    this.sortData(this.sortColumn, this.sortDirection);
    
    this.currentPage = 1;
    this.updatePagination();
    this.renderTable();
  }

  sortData(column: string, direction: 'asc' | 'desc') {
    this.sortColumn = column;
    this.sortDirection = direction;
    
    this.filteredData.sort((a, b) => {
      let valueA: any;
      let valueB: any;
      
      switch(column) {
        case 'date':
          valueA = new Date(a.date).getTime();
          valueB = new Date(b.date).getTime();
          break;
        case 'type':
          valueA = this.translate.instant(this.getTypeText(a.type));
          valueB = this.translate.instant(this.getTypeText(b.type));
          break;
        case 'operation':
          valueA = this.translate.instant(a.operationKey);
          valueB = this.translate.instant(b.operationKey);
          break;
        case 'details':
          valueA = this.formatDetails(a);
          valueB = this.formatDetails(b);
          break;
        case 'status':
          valueA = this.translate.instant(this.getStatusText(a.status));
          valueB = this.translate.instant(this.getStatusText(b.status));
          break;
        default:
          valueA = a.date;
          valueB = b.date;
      }
      
      if (valueA < valueB) {
        return direction === 'asc' ? -1 : 1;
      }
      if (valueA > valueB) {
        return direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
    
    this.renderTable();
  }

  toggleSort(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.sortData(this.sortColumn, this.sortDirection);
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'fa-sort';
    }
    return this.sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down';
  }

  getStartIndex(): number {
    return (this.currentPage - 1) * this.rowsPerPage + 1;
  }

  getEndIndex(): number {
    return Math.min(this.currentPage * this.rowsPerPage, this.filteredData.length);
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.renderTable();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.renderTable();
    }
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.renderTable();
    }
  }

  getPageNumbers(): number[] {
    const pages = [];
    const total = this.totalPages;
    const current = this.currentPage;
    
    if (total <= 5) {
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      if (current <= 3) {
        pages.push(1, 2, 3, 4, 5);
      } else if (current >= total - 2) {
        for (let i = total - 4; i <= total; i++) {
          pages.push(i);
        }
      } else {
        for (let i = current - 2; i <= current + 2; i++) {
          pages.push(i);
        }
      }
    }
    
    return pages;
  }

  // Méthodes pour la modale
  openDetailsModal(item: HistoryItem) {
    this.selectedItem = item;
    this.detailsModalOpen = true;
  }

  closeDetailsModal() {
    this.detailsModalOpen = false;
    this.selectedItem = null;
  }

  async exportData() {
    if (this.filteredData.length === 0) {
      const alert = await this.alertController.create({
        header: this.translate.instant('HISTORY.EXPORT.TITLE'),
        message: this.translate.instant('HISTORY.EXPORT.NO_DATA'),
        buttons: [this.translate.instant('COMMON.OK')]
      });
      await alert.present();
      return;
    }

    const exportData = this.filteredData.map(item => ({
      Date: item.date,
      Type: this.translate.instant(this.getTypeText(item.type)),
      Opération: this.translate.instant(item.operationKey),
      Détails: this.formatDetails(item),
      Statut: this.translate.instant(this.getStatusText(item.status))
    }));

    const csvContent = [
      Object.keys(exportData[0]).join(';'),
      ...exportData.map(item => Object.values(item).map(value => `"${String(value).replace(/"/g, '""')}"`).join(';'))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `historique_agritunisie_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    const successAlert = await this.alertController.create({
      header: this.translate.instant('HISTORY.EXPORT.SUCCESS_TITLE'),
      message: this.translate.instant('HISTORY.EXPORT.SUCCESS_MESSAGE', { count: this.filteredData.length }),
      buttons: [this.translate.instant('COMMON.OK')]
    });
    await successAlert.present();
  }

  // ============ DÉCONNEXION ============
  logout() {
    localStorage.removeItem('current_user');
    this.router.navigate(['/login']);
  }
}