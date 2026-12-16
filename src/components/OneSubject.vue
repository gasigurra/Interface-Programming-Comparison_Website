<script>

import subjectsData from '../../server/data/the_subjects.json';

    export default {
  name: 'OneSubject',
  props: {
    lang: String,
    selected: String,
    usedSubjects: {
      type: Array,
      default: () => []
    }
  },
  data: function () {
  return {
    subjects: Object.keys(subjectsData),
    subjectsByCategory: subjectsData,
    selectedSubject: this.selected,
    };
  },
  watch: {
    selected: function (value) {
      this.selectedSubject = value;
    }
  },

  mounted: function () {
    this.$emit('subjects-loaded', this.subjects.length);
  },
  
  methods: {
    chooseSubject: function (subject) {
      if (this.usedSubjects.includes(subject)) {
        return;
      }
      this.selectedSubject = subject;
      this.$emit('choose', {
        name: subject,
      });
    }
  }
};

</script>

<template>
    <div class="buttonSubjects">
      <button
        v-for="subject in subjects"
        :key="subject"
        type="button" 
        :class="{ active: selectedSubject === subject }"
        @click="chooseSubject(subject)"
        >
        {{ subject }}
        </button>
    </div>
</template>


<style>
.buttonSubjects button {
  background-color: var(--button-color);
  color: white;
  cursor: pointer;
}

.buttonSubjects button:hover:not(:disabled) {
  background-color: var(--button-hover-color);
  color: #ffffff;
}

.buttonSubjects button.active {
  background-color: var(--button-selected-color);
  color: #ffffff;
}

.buttonSubjects button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>