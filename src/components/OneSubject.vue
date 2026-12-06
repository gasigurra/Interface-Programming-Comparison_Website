<script>
    const theSubject = [
        {name: "Matte"}, 
        {name: "Fysik"},
        {name: "Kemi"},
        {name: "Programmering"}]

    export default {
  name: 'OneSubject',
  props: {
    lang: String
  },
  data: function () {
  return {
    subjects: theSubject,
    selectedSubject: null,
    }
  },
  methods: {
    chooseSubject: function (subject) {
    this.selectedSubject = subject.name;
    this.$emit('choose', subject);
    }
  }
};

</script>

<template>
    <div class="buttonSubjects">
      <button
        v-for="subject in subjects"
        :key="subject.name"
        type="button" 
        :class="{ active: selectedSubject === subject.name }"
        @click="chooseSubject(subject)"
        >
        {{ subject.name }}
        </button>
    </div>
</template>


<style>
.buttonSubjects button {
  background-color: var(--button-color);
  color: white;
  cursor: pointer;
}

.buttonSubjects button:hover {
  background-color: var(--button-hover-color);
  color: #ffffff;
}

.buttonSubjects button.active {
  background-color: var(--button-selected-color);
  color: #ffffff;
}
</style>