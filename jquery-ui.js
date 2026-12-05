'use strict';

/**
 * ProjectHub - jQuery DOM Manipulation, Selectors, Effects, Traversing & $.ajax
 * Enhances interactive panels on Projects & About pages gracefully when jQuery is present.
 */

(function ($) {
  if (!$) return;

  $(function () {
    // 1. jQuery Effects & Traversing: collapsible "New Project" drawer on projects.html
    $('#toggleProjectDrawer').on('click', function () {
      const $btn = $(this);
      const $drawer = $btn.closest('.projects-toolbar').siblings('#newProjectDrawer');
      $drawer.stop(true, true).slideToggle(220, function () {
        const isOpen = $drawer.is(':visible');
        $btn.text(isOpen ? 'Close Form' : '+ New Project');
      });
    });

    // 2. jQuery Traversing & Effects: syllabus topic filter & activity feed on about.html
    $('#syllabusFilter').on('input', function () {
      const term = $(this).val().toLowerCase().trim();
      const $rows = $('#syllabusTable tbody tr');
      $rows.each(function () {
        const match = $(this).text().toLowerCase().indexOf(term) !== -1;
        $(this).toggle(match);
      });
    });

    function renderActivityFeed(items) {
      const $list = $('#jqueryActivityList');
      if (!$list.length) return;
      $list.empty();

      if (!items || items.length === 0) {
        $list.append('<li class="list-group-item text-muted">No recent activity logged yet.</li>');
        return;
      }

      items.slice(0, 6).forEach((entry) => {
        const formatted = entry.timestamp ? new Date(entry.timestamp).toLocaleString() : '';
        const $li = $('<li class="list-group-item d-flex justify-content-between align-items-start gap-2"></li>');
        const $left = $('<div></div>');
        $left.append($('<strong class="d-block"></strong>').text(entry.detail || entry.action));
        $left.append($('<small class="text-muted"></small>').text(`${entry.actor || 'System'} \u2022 ${formatted}`));
        const $badge = $('<span class="badge ph-badge"></span>').text(entry.action || 'EVENT');
        $li.append($left, $badge);
        $list.append($li);
      });

      $list.hide().fadeIn(240);
    }

    if ($('#jqueryActivityList').length && typeof ProjectHubAPI !== 'undefined') {
      ProjectHubAPI.loadActivityWithJQuery((err, items) => {
        if (!err) renderActivityFeed(items);
      });

      $('#refreshActivityBtn').on('click', function () {
        const $btn = $(this);
        $btn.prop('disabled', true).text('Refreshing...');
        ProjectHubAPI.loadActivityWithJQuery((err, items) => {
          $btn.prop('disabled', false).text('Refresh via $.ajax');
          if (!err) renderActivityFeed(items);
        });
      });
    }
  });
})(window.jQuery);
