'use strict';

/**
 * ProjectHub - ES6 OOP Models, Prototype Constructors, RegExp Validators & Flux Store
 * Demonstrates: Strict Mode, Classes, Inheritance (extends/super), Private Fields (#),
 * Getters/Static Methods, Constructor Functions + Prototypes, RegExp, Closures.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_REGEX = /[^a-z0-9]+/g;

class ValidationError extends Error {
  constructor(message) {
    super(message || 'Invalid input provided.');
    this.name = 'ValidationError';
  }
}

/**
 * Prototype-based Constructor Function (classic JS OOP)
 */
function AuditEntry(action, actor, detail) {
  this.id = Date.now() + Math.floor(Math.random() * 1000);
  this.action = String(action || 'UPDATE');
  this.actor = String(actor || 'System');
  this.detail = String(detail || '');
  this.timestamp = new Date().toISOString();
}

AuditEntry.prototype.formatTime = function () {
  try {
    return new Date(this.timestamp).toLocaleString();
  } catch (e) {
    return this.timestamp;
  }
};

AuditEntry.prototype.toRecord = function () {
  return {
    id: this.id,
    action: this.action,
    actor: this.actor,
    detail: this.detail,
    timestamp: this.timestamp
  };
};

/**
 * ES6 Class Hierarchy with Encapsulation & Inheritance
 */
class BaseEntity {
  #createdAt;

  constructor(id) {
    this.id = id;
    this.#createdAt = new Date().toISOString();
  }

  get createdAt() {
    return this.#createdAt;
  }

  static slugify(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(SLUG_REGEX, '-')
      .replace(/^-|-$/g, '');
  }
}

class ProjectModel extends BaseEntity {
  constructor(raw) {
    super(raw.id);
    this.title = raw.title;
    this.description = raw.description || '';
    this.teamId = raw.teamId;
    this.leader = raw.leader || 'Manager';
    this.startDate = raw.startDate || '';
    this.deadline = raw.deadline || '';
    this.status = raw.status || 'progress';
    this.checklist = Array.isArray(raw.checklist) ? raw.checklist : [];
  }

  get progressPercent() {
    if (this.checklist.length === 0) {
      return this.status === 'completed' ? 100 : 0;
    }
    const doneCount = this.checklist.reduce((acc, item) => acc + (item.done ? 1 : 0), 0);
    return Math.round((doneCount / this.checklist.length) * 100);
  }

  get statusLabel() {
    switch (this.status) {
      case 'completed':
        return 'Completed';
      case 'pending':
        return 'Pending';
      default:
        return 'In Progress';
    }
  }

  static from(raw) {
    return new ProjectModel(raw);
  }
}

class TeamModel extends BaseEntity {
  constructor(raw) {
    super(raw.id);
    this.name = raw.name;
    this.description = raw.description || '';
    this.members = Array.isArray(raw.members) ? raw.members : [];
  }

  get memberCount() {
    return this.members.length;
  }

  hasMember(email) {
    const target = String(email || '').trim().toLowerCase();
    return this.members.some((m) => String(m.email).trim().toLowerCase() === target);
  }

  static from(raw) {
    return new TeamModel(raw);
  }
}

class TaskModel extends BaseEntity {
  constructor(raw) {
    super(raw.id);
    this.title = raw.title;
    this.teamId = raw.teamId;
    this.projectId = raw.projectId || '';
    this.priority = raw.priority || 'medium';
    this.done = Boolean(raw.done);
    this.assignedTo = raw.assignedTo || '';
  }

  isAssignedTo(email) {
    return Boolean(this.assignedTo) && this.assignedTo.toLowerCase() === String(email || '').toLowerCase();
  }

  static from(raw) {
    return new TaskModel(raw);
  }
}

/**
 * Higher-order Closure: Flux-style Dispatcher & Store
 */
function createFluxDispatcher() {
  const listeners = new Set();

  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispatch(action) {
      listeners.forEach((fn) => {
        try {
          fn(action);
        } catch (err) {
          console.error('Flux listener error:', err);
        }
      });
    }
  };
}

const projectHubDispatcher = createFluxDispatcher();
