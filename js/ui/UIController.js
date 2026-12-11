// ============================================================
// 介面控制器（UIController）——DOM 事件與元件串接
//   · 建立 renderer / moveList / storage / gameManager
//   · 綁定選單、按鈕、棋盤點擊、響應式調整
//   · 提供 GameManager 所需的回呼：setStatus / setAiThinking / showResult
// ============================================================
import { BoardRenderer } from '../render/BoardRenderer.js';
import { MoveList } from './MoveList.js';
import { StorageManager } from '../store/StorageManager.js';
import { GameManager } from '../game/GameManager.js';
import { AIEngine } from '../ai/AIEngine.js';
import { Sound } from '../utils/Sound.js';

const $ = (id) => document.getElementById(id);

export class UIController {
  constructor() {
    this.doms = {
      board: $('board'),
      moveList: $('move-list'),
      status: $('status'),
      modeSingle: $('mode-single'),
      modeDouble: $('mode-double'),
      difficulty: $('difficulty'),
      playerColor: $('player-color'),
      btnNewGame: $('btn-new-game'),
      btnUndo: $('btn-undo'),
      btnSound: $('btn-sound'),
      btnExport: $('btn-export'),
      btnImport: $('btn-import'),
      aiIndicator: $('ai-indicator'),
      resultModal: $('result-modal'),
      resultText: $('result-text'),
      btnCloseResult: $('btn-close-result'),
    };
    this.settings = null;
  }

  init() {
    const d = this.doms;
    if (!d.board) {
      console.error('找不到 #board canvas，請檢查 index.html');
      return;
    }

    this.storage = new StorageManager();
    this.renderer = new BoardRenderer(d.board);
    this.moveList = new MoveList(d.moveList);
    this.game = new GameManager(this.renderer, this.moveList, this.storage, this);

    this.settings = this.storage.getSettings();
    this.game.applySettings(this.settings);
    this.syncControls();

    this.bindEvents();
    this.resize();
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe($('board-container') || d.board.parentElement);
    }
    window.addEventListener('resize', () => this.resize());

    this.game.newGame(this.settings);
  }

  /* ---------------- 事件綁定 ---------------- */
  bindEvents() {
    const d = this.doms;

    // 模式切換
    d.modeSingle.addEventListener('change', () => this.onModeChange('single'));
    d.modeDouble.addEventListener('change', () => this.onModeChange('double'));

    // 難度
    d.difficulty.addEventListener('change', () => {
      this.settings.difficulty = d.difficulty.value;
      this.game.applySettings(this.settings);
      this.storage.saveSettings(this.settings);
    });

    // 玩家方色（單人）
    d.playerColor.addEventListener('change', () => {
      this.settings.playerColor = d.playerColor.value;
      this.storage.saveSettings(this.settings);
      this.game.newGame(this.settings);
    });

    // 按鈕
    d.btnNewGame.addEventListener('click', () => this.game.newGame(this.settings));
    d.btnUndo.addEventListener('click', () => this.game.undo());
    d.btnExport.addEventListener('click', () => this.game.exportCurrentRecord('完成'));
    d.btnSound.addEventListener('click', () => this.toggleSound());
    d.btnCloseResult.addEventListener('click', () => this.showResult(null));

    // 導入棋譜
    d.btnImport.addEventListener('click', () => this.onImport());

    // 棋盤點擊
    d.board.addEventListener('click', (e) => this.onBoardClick(e));
  }

  onModeChange(mode) {
    this.settings.mode = mode;
    this.storage.saveSettings(this.settings);
    this.syncControls();
    this.game.newGame(this.settings);
  }

  toggleSound() {
    this.settings.sound = !this.settings.sound;
    this.game.soundEnabled = this.settings.sound;
    Sound.setEnabled(this.settings.sound);
    this.updateSoundIcon();
    this.storage.saveSettings(this.settings);
  }

  onImport() {
    const text = prompt('請貼上記譜（以空格分隔，例如：炮二平五 馬八進七');
    if (!text) return;
    const ok = this.game.replayFromNotation(text);
    if (!ok) alert('無法辨識此記譜或目前無對應合法走法，請檢查後重試。');
  }

  onBoardClick(e) {
    const canvas = this.renderer.canvas;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const x = Math.round((mx - this.renderer.originX) / this.renderer.cell);
    const y = Math.round((my - this.renderer.originY) / this.renderer.cell);
    if (x < 0 || x > 8 || y < 0 || y > 9) return;
    this.game.handleCellClick(x, y);
  }

  /* ---------------- 響應式 ---------------- */
  resize() {
    const container = $('board-container') || this.renderer.canvas.parentElement;
    const maxW = container.clientWidth - 16;
    const maxH = container.clientHeight - 16;
    if (maxW > 0 && maxH > 0) this.renderer.resize(maxW, maxH);
  }

  /* ---------------- 控制項同步 ---------------- */
  syncControls() {
    const d = this.doms;
    d.modeSingle.checked = this.settings.mode === 'single';
    d.modeDouble.checked = this.settings.mode === 'double';
    d.difficulty.value = this.settings.difficulty;
    d.playerColor.value = this.settings.playerColor;
    // 單人模式才顯示方色選擇
    d.playerColor.parentElement.style.display = this.settings.mode === 'single' ? '' : 'none';
    this.updateSoundIcon();
  }

  updateSoundIcon() {
    this.doms.btnSound.textContent = this.settings.sound ? '🔊 音效開' : '🔇 音效關';
  }

  /* ---------------- GameManager 回呼 ---------------- */
  setStatus(text, isOver) {
    const s = this.doms.status;
    s.textContent = text;
    s.classList.toggle('over', !!isOver);
  }

  setAiThinking(on) {
    this.doms.aiIndicator.style.display = on ? 'inline-block' : 'none';
    this.doms.btnNewGame.disabled = on;
    this.doms.btnUndo.disabled = on;
  }

  showResult(label) {
    const modal = this.doms.resultModal;
    if (!label) {
      modal.style.display = 'none';
      return;
    }
    this.doms.resultText.textContent = label;
    modal.style.display = 'flex';
  }
}
