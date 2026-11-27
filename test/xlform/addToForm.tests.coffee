{expect} = require('../helper/fauxChai')

# jsdom has no TextEncoder; a module that the editor view loads needs it.
{TextEncoder, TextDecoder} = require('util')
global.TextEncoder ?= TextEncoder
global.TextDecoder ?= TextDecoder

$view = require("../../jsapp/xlform/src/_view")
$model = require("../../jsapp/xlform/src/_model")

# The Library card "Add to form" button (EditableForm.tsx) passes
# `position: survey.rows.length` to the same `ngScope.handleItem` that a
# drag-and-drop from the Library calls (view.surveyApp.coffee sortable
# `receive`). This checks that both give the same position, and that an
# insert at that position puts the library item at the end of the form.
do ->
  describe 'addToForm.tests; Add to form button matches a drop at the end', ->
    beforeEach ->
      @handled = []
      # jQuery UI sortable is not loaded in jest. Record the options each list
      # is set up with, so the test can call the real `receive` handler.
      @sortableSetups = []
      @origSortable = $.fn.sortable
      setups = @sortableSetups
      $.fn.sortable = (opts) ->
        setups.push({el: @[0], opts}) if $.isPlainObject(opts)
        @
      @survey = $model.Survey.load(
        survey: [
          ['type'               , 'name' , 'label'    ]
          ['text'               , 'q1'   , 'Question1']
          ['select_one colors'  , 'q2'   , 'Question2']
          ['begin group'        , 'grp'               ]
          ['text'               , 'g1q1' , 'GroupQ1'  ]
          ['end group'                                ]
        ]
        choices: [
          ['list name', 'name', 'label']
          ['colors'   , 'red' , 'Red'  ]
          ['colors'   , 'blue', 'Blue' ]
        ]
      )
      @div = $('<div>', class: 'test-div').prependTo('body')
      @app = new $view.SurveyApp({
        survey: @survey
        ngScope: {handleItem: (data) => @handled.push(data)}
      })
      @div.append @app.$el
      @app.render()
      @list = @app.$('.survey-editor__list')
      listSetup = (x for x in @sortableSetups when x.el is @list[0]).pop()
      receive = listSetup.opts.receive

      # Calls the real sortable `receive` handler of the top-level list with a
      # library item dropped right after `prevEl`.
      @dropAfter = (prevEl) =>
        item = $('<li>').data('uid', 'libItemUid').insertAfter(prevEl)
        receive({}, {item: item, sender: {sortable: -> }})
        item.remove()
        @handled[@handled.length - 1]

    afterEach ->
      $('.test-div').remove()
      $.fn.sortable = @origSortable

    it 'gives the same position as a drop after the last top-level row', ->
      buttonPosition = @survey.rows.length
      lastRowEl = @list.children('li').last()
      expect(@dropAfter(lastRowEl).position).toBe(buttonPosition)
      expect(@dropAfter(lastRowEl).groupId).toBe(undefined)
      ``

    it 'counts a group as one top-level row', ->
      expect(@survey.rows.length).toBe(3)
      ``

    it 'drop at the top gives position 0 (the empty-form row is not counted)', ->
      nullTopRow = @list.children('.survey-editor__null-top-row')
      expect(nullTopRow.length).toBe(1)
      expect(@dropAfter(nullTopRow).position).toBe(0)
      ``

    it 'inserting the library item at that position appends it after the last row', ->
      library = $model.Survey.loadDict({
        survey: [
          {type: 'select_one sizes', name: 'lib_q', label: 'LibQ'}
          {type: 'begin_group', name: 'lib_grp', label: 'LibGroup'}
          {type: 'text', name: 'lib_g_q', label: 'LibGroupQ'}
          {type: 'end_group'}
        ]
        choices: [
          {list_name: 'sizes', name: 's', label: 'Small'}
          {list_name: 'sizes', name: 'l', label: 'Large'}
        ]
      }, @survey)
      @survey.insertSurvey(library, @survey.rows.length)

      topNames = @survey.rows.map (r) -> r.get('name').get('value')
      expect(topNames).toEqual(['q1', 'q2', 'grp', 'lib_q', 'lib_grp'])

      libQ = @survey.rows.at(3)
      choiceNames = libQ.getList().options.map (o) -> o.get('name')
      expect(choiceNames).toEqual(['s', 'l'])

      libGroup = @survey.rows.at(4)
      expect(libGroup.rows.map (r) -> r.get('name').get('value')).toEqual(['lib_g_q'])
      ``
