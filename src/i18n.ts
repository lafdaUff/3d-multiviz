import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// import Backend from 'i18next-http-backend';
// import LanguageDetector from 'i18next-browser-languagedetector';
// don't want to use this?
// have a look at the Quick start guide 
// for passing in lng and translations on init

i18n
  // load translation using http -> see /public/locales (i.e. https://github.com/i18next/react-i18next/tree/master/example/react/public/locales)
  // learn more: https://github.com/i18next/i18next-http-backend
  // want your translations to be loaded from a professional CDN? => https://github.com/locize/react-tutorial#step-2---use-the-locize-cdn
//   .use(Backend)
//   // detect user language
//   // learn more: https://github.com/i18next/i18next-browser-languageDetector
//   .use(LanguageDetector)
  // pass the i18n instance to react-i18next.
  .use(initReactI18next)
  // init i18next
  // for all options read: https://www.i18next.com/overview/configuration-options
  .init({
    fallbackLng: 'en',
    debug: true,
    lng: 'pt', 

    resources: {
      en: {
        translation: {
          "collection": {
            "name": "Lafda internal collection",
            "desc": "© Universidade Federal Fluminense - 2025"
          },
          "tutorial": {
            "title": "How to navigate",
            "moreInfo": "For more information, visit the",
            "lafdaSite": "Lafda website",
            "navigate": "Navigate",
            "step1": {"label": "Orbit", "description": "Left click + drag / drag with one finger (touch). The orbit is around the object."},
            "step2": {"label": "Zoom", "description": "Scroll wheel / pinch (touch)"},
            "step3": {"label": "Select", "description": "Left click / single tap (touch) to view metadata"},
            "step4": {"label": "Position", "description": "Click on the object and drag to reposition it"}
          },
          "viewport": {"resetView": "Reset view", "hoverTip": "View metadata", "loading": "Loading model…"},
          "advanced": {
            "title": "Advanced options",
            "showGrid": "Show grid",
            "gridSize": "Grid size",
            "language": "Language",
            "scale": {
              "title": "Scale references",
              "unit": "Unit",
              "ruler": "Ruler",
              "dimensions": "Dimension lines",
              "height": "Height",
              "width": "Width",
              "depth": "Depth",
              "reference": "Reference object",
              "card": "Card",
              "coin": "Coin",
              "can": "Can",
              "bar": "Scale bar"
            }
          },
          "scale": {
            "reference": {"card": "Credit card", "coin": "R$ 1 coin", "can": "350 ml can"}
          },
          "units": {"cm": "cm", "in": "in", "m": "m"},
          "dataManager": {
            "open": "Data Manager",
            "close": "Close",
            "hint": "Edit the collection, its fields and models (development only)"
          },
          "search": {
            "placeholder": "Search",
            "clear": "Clear search",
            "results_one": "{{count}} model",
            "results_other": "{{count}} models"
          },
          "filters": {
            "title": "Filters",
            "open": "Filter by metadata",
            "close": "Close filters",
            "clear": "Clear filters",
            "remove": "Remove filter",
            "empty": "No metadata available to filter",
            "groupBy": "Group by",
            "noGroup": "None",
            "noValue": "Not informed",
            "seeSimilar": "See models with \"{{value}}\"",
            "show_one": "Show {{count}} model",
            "show_other": "Show {{count}} models"
          },
          "list": {"empty": "No items found"}
        }
      },
      pt: {
        translation: {
          "collection": {
            "name": "Acervo interno do Lafda",
            "desc": "© Universidade Federal Fluminense - 2025"
          },
          "tutorial": {
            "title": "Como navegar",
            "moreInfo": "Para mais informações, acesse o",
            "lafdaSite": "site do Lafda",
            "navigate": "Navegar",
            "step1": {"label": "Órbita", "description": "Clique esquerdo + arraste / arraste com um dedo (touch). A órbita é ao redor do objeto."},
            "step2": {"label": "Zoom", "description": "Segure ou role o scroll / Faça pinça (touch)"},
            "step3": {"label": "Selecionar", "description": "clique esquerdo / toque único (touch) para visualizar metadados"},
            "step4": {"label": "Posicionar", "description": "Clique no objeto e arraste para reposicioná-lo"}
          },
            "viewport": {"resetView": "Redefinir visão", "hoverTip": "Visualizar metadados", "loading": "Carregando modelo…"},
            "advanced": {
              "title": "Opções avançadas",
              "showGrid": "Mostrar grid",
              "gridSize": "Tamanho do grid",
              "language": "Idioma",
              "scale": {
                "title": "Referências de escala",
                "unit": "Unidade",
                "ruler": "Régua",
                "dimensions": "Cotas",
                "height": "Altura",
                "width": "Largura",
                "depth": "Profundidade",
                "reference": "Objeto de referência",
                "card": "Cartão",
                "coin": "Moeda",
                "can": "Lata",
                "bar": "Barra de escala"
              }
            },
            "scale": {
              "reference": {"card": "Cartão de crédito", "coin": "Moeda de R$ 1", "can": "Lata de 350 ml"}
            },
            "units": {"cm": "cm", "in": "pol", "m": "m"},
            "dataManager": {
              "open": "Gerenciador de dados",
              "close": "Fechar",
              "hint": "Editar a coleção, seus campos e modelos (apenas em desenvolvimento)"
            },
            "search": {
              "placeholder": "Pesquisar",
              "clear": "Limpar busca",
              "results_one": "{{count}} modelo",
              "results_other": "{{count}} modelos"
            },
            "filters": {
              "title": "Filtros",
              "open": "Filtrar por metadado",
              "close": "Fechar filtros",
              "clear": "Limpar filtros",
              "remove": "Remover filtro",
              "empty": "Nenhum metadado disponível para filtrar",
              "groupBy": "Agrupar por",
              "noGroup": "Nenhum",
              "noValue": "Não informado",
              "seeSimilar": "Ver modelos com \"{{value}}\"",
              "show_one": "Ver {{count}} modelo",
              "show_other": "Ver {{count}} modelos"
            },
            "list": {"empty": "Nenhum item encontrado"}
        }
      }
    },

    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },

  });


export default i18n;